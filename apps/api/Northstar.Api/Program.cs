// Purpose: ASP.NET Core minimal API for Northstar Invest.
// Versioned routes under /api/v1. Simulated data only: no broker,
// no real orders, no secrets. The backend validates every order.
using Northstar.Api;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<SimulationStore>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseCors();

app.MapGet("/api/v1/health", () => Results.Ok(new { status = "ok", mode = "simulated" }));

app.MapGet("/api/v1/assets", (SimulationStore store) => Results.Ok(store.Assets));

app.MapGet("/api/v1/assets/{symbol}", (string symbol, SimulationStore store) =>
    store.Find(symbol) is { } asset
        ? Results.Ok(asset)
        : Results.Problem($"Unknown simulated asset '{symbol}'.", statusCode: 404));

app.MapGet("/api/v1/portfolio", (SimulationStore store) => Results.Ok(store.Portfolio));

app.MapGet("/api/v1/watchlist", (SimulationStore store) => Results.Ok(store.Watchlist));

app.MapPut("/api/v1/watchlist/{symbol}", (string symbol, SimulationStore store) =>
    store.SetWatched(symbol, true)
        ? Results.Ok(store.Watchlist)
        : Results.Problem($"Unknown simulated asset '{symbol}'.", statusCode: 404));

app.MapDelete("/api/v1/watchlist/{symbol}", (string symbol, SimulationStore store) =>
    store.SetWatched(symbol, false)
        ? Results.Ok(store.Watchlist)
        : Results.Problem($"Unknown simulated asset '{symbol}'.", statusCode: 404));

app.MapPost("/api/v1/orders", (OrderRequest request, HttpRequest http, SimulationStore store) =>
{
    // Idempotency-Key header wins; body field is the fallback.
    var key = http.Headers["Idempotency-Key"].FirstOrDefault()
              ?? request.IdempotencyKey
              ?? Guid.NewGuid().ToString("N");
    var (result, error) = store.PlaceOrder(request, key);
    return error is not null
        ? Results.Problem(error, statusCode: 422)
        : Results.Ok(result);
});

app.Run();

// Exposed so the test project can use WebApplicationFactory<Program>.
public partial class Program { }
