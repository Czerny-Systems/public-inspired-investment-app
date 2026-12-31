// Purpose: ASP.NET Core minimal API for Northstar Invest.
// Versioned routes under /api/v1. Simulated data only: no broker,
// no real orders, no secrets. The backend validates every order and
// defines truth for cash, holdings, watchlist, and fills.
//
// Production shape: problem-details errors, config-driven CORS,
// rate limiting, health checks, OpenAPI/Swagger (config-gated),
// security headers, and structured logging. Configuration comes from
// appsettings.json + environment variables; nothing secret lives here.
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Northstar.Api;

var builder = WebApplication.CreateBuilder(args);

// --- Services -----------------------------------------------------------
builder.Services.AddSingleton<SimulationStore>();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "Northstar Invest API (simulated)",
        Version = "v1",
        Description = "Simulated investing practice API by Czerny Systems. " +
                      "All data is fictional practice data; no real trading.",
    });
});

// CORS origins come from configuration (Cors:AllowedOrigins), never code.
// Local default covers the Vite dev server; production sets the real
// frontend origin via appsettings.Production.json or environment:
//   Cors__AllowedOrigins__0=https://your-frontend.example
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:5173" };
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

// Generous fixed-window limit: abuse protection, not a paywall.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("api", limiter =>
    {
        limiter.PermitLimit = builder.Configuration.GetValue("RateLimit:PermitLimit", 300);
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
    });
});

var app = builder.Build();

// --- Middleware ---------------------------------------------------------
app.UseExceptionHandler();          // unhandled errors -> problem details
app.UseStatusCodePages();           // bare 404/405 -> problem details
app.Use(async (context, next) =>    // baseline security headers
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    await next();
});
app.UseCors();
app.UseRateLimiter();

// Swagger is on in Development, or anywhere config explicitly enables it
// (Swagger:Enabled=true). Keep it off on a public production API unless
// you mean to publish the contract.
if (app.Environment.IsDevelopment() ||
    builder.Configuration.GetValue("Swagger:Enabled", false))
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Northstar Invest API v1"));
}

// --- Routes (versioned) ---------------------------------------------------
var api = app.MapGroup("/api/v1").RequireRateLimiting("api");

api.MapGet("/health", () => Results.Ok(new { status = "ok", mode = "simulated" }))
    .WithTags("Health").WithSummary("Health check; reports simulated mode.");
app.MapHealthChecks("/health");

api.MapGet("/assets", (SimulationStore store) => Results.Ok(store.Assets))
    .WithTags("Assets").WithSummary("Simulated asset catalog with price history.");

api.MapGet("/assets/{symbol}", (string symbol, SimulationStore store) =>
    store.Find(symbol) is { } asset
        ? Results.Ok(asset)
        : Results.Problem($"Unknown simulated asset '{symbol}'.", statusCode: 404))
    .WithTags("Assets").WithSummary("One simulated asset; 404 if unknown.");

api.MapGet("/portfolio", (SimulationStore store) => Results.Ok(store.Portfolio))
    .WithTags("Portfolio").WithSummary("Simulated cash and holdings.");

api.MapGet("/watchlist", (SimulationStore store) => Results.Ok(store.Watchlist))
    .WithTags("Watchlist").WithSummary("Watched symbols.");

api.MapPut("/watchlist/{symbol}", (string symbol, SimulationStore store) =>
    store.SetWatched(symbol, true)
        ? Results.Ok(store.Watchlist)
        : Results.Problem($"Unknown simulated asset '{symbol}'.", statusCode: 404))
    .WithTags("Watchlist").WithSummary("Watch a symbol.");

api.MapDelete("/watchlist/{symbol}", (string symbol, SimulationStore store) =>
    store.SetWatched(symbol, false)
        ? Results.Ok(store.Watchlist)
        : Results.Problem($"Unknown simulated asset '{symbol}'.", statusCode: 404))
    .WithTags("Watchlist").WithSummary("Unwatch a symbol.");

api.MapPost("/orders", (OrderRequest? request, HttpRequest http,
    SimulationStore store, ILogger<Program> logger) =>
{
    if (request is null || string.IsNullOrWhiteSpace(request.Symbol) ||
        string.IsNullOrWhiteSpace(request.Side))
    {
        return Results.Problem(
            "Order body must include symbol, side ('buy' or 'sell'), and amountUsd.",
            statusCode: 422);
    }

    // Idempotency-Key header wins; body field is the fallback.
    var key = http.Headers["Idempotency-Key"].FirstOrDefault()
              ?? request.IdempotencyKey
              ?? Guid.NewGuid().ToString("N");
    var (result, error) = store.PlaceOrder(request, key);
    if (error is not null)
    {
        logger.LogInformation("Simulated order rejected: {Reason}", error);
        return Results.Problem(error, statusCode: 422);
    }
    logger.LogInformation(
        "Simulated {Side} filled: {Symbol} {AmountUsd} USD (order {OrderId})",
        result!.Side, result.Symbol, result.AmountUsd, result.OrderId);
    return Results.Ok(result);
})
    .WithTags("Orders")
    .WithSummary("Place a simulated fractional order. Send an Idempotency-Key header; retries with the same key return the original fill.");

app.Run();

// Exposed so the test project can use WebApplicationFactory<Program>.
public partial class Program { }
