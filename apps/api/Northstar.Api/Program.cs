// Purpose: composition root for the Northstar Invest API (simulated).
// Versioned routes under /api/v1. No broker, no real orders, no secrets:
// configuration comes from appsettings + environment variables.
// Layering: Endpoints -> Services -> Data (SimulationStore) + Domain/Dtos.
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Northstar.Api.Configuration;
using Northstar.Api.Data;
using Northstar.Api.Endpoints;
using Northstar.Api.Middleware;
using Northstar.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// --- Configuration (options pattern; env vars override appsettings) -----
builder.Services.Configure<CorsOptions>(
    builder.Configuration.GetSection(CorsOptions.SectionName));
builder.Services.Configure<SwaggerOptions>(
    builder.Configuration.GetSection(SwaggerOptions.SectionName));
builder.Services.Configure<RateLimitOptions>(
    builder.Configuration.GetSection(RateLimitOptions.SectionName));
builder.Services.Configure<SimulationOptions>(
    builder.Configuration.GetSection(SimulationOptions.SectionName));

// --- Services -------------------------------------------------------------
builder.Services.AddSingleton<PricingService>();
builder.Services.AddSingleton<SimulationStore>();
builder.Services.AddSingleton<PortfolioService>();
builder.Services.AddSingleton<OrderService>();
builder.Services.AddSingleton<SearchService>();
builder.Services.AddSingleton<AlertService>();
builder.Services.AddSingleton<RecurringService>();
builder.Services.AddSingleton<FeedService>();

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
                      "All companies, prices, and posts are fictional practice " +
                      "data; no real trading, no real money.",
    });
});

// CORS origins come from configuration (Cors:AllowedOrigins), never code.
var corsOptions = builder.Configuration
    .GetSection(CorsOptions.SectionName).Get<CorsOptions>() ?? new CorsOptions();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(corsOptions.AllowedOrigins).AllowAnyHeader().AllowAnyMethod()));

// Generous fixed-window limit: abuse protection, not a paywall.
var rateLimitOptions = builder.Configuration
    .GetSection(RateLimitOptions.SectionName).Get<RateLimitOptions>() ?? new RateLimitOptions();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("api", limiter =>
    {
        limiter.PermitLimit = rateLimitOptions.PermitLimit;
        limiter.Window = TimeSpan.FromSeconds(rateLimitOptions.WindowSeconds);
        limiter.QueueLimit = 0;
    });
});

var app = builder.Build();

// --- Middleware -------------------------------------------------------------
app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseStatusCodePages();
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();
app.UseCors();
app.UseRateLimiter();

// Swagger: Development, or anywhere config explicitly enables it.
var swaggerOptions = app.Services.GetRequiredService<IOptions<SwaggerOptions>>().Value;
if (app.Environment.IsDevelopment() || swaggerOptions.Enabled)
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Northstar Invest API v1"));
}

// --- Routes -------------------------------------------------------------------
app.MapHealthChecks("/health");
app.MapGroup("/api/v1").RequireRateLimiting("api").MapNorthstarEndpoints();

app.Run();

// Exposed so the test project can use WebApplicationFactory<Program>.
public partial class Program { }
