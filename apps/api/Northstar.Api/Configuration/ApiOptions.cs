// Purpose: strongly-typed configuration. Values come from appsettings
// + environment variables (e.g. Cors__AllowedOrigins__0). No secrets here.
namespace Northstar.Api.Configuration;

public sealed class CorsOptions
{
    public const string SectionName = "Cors";
    public string[] AllowedOrigins { get; set; } = { "http://localhost:5173" };
}

public sealed class SwaggerOptions
{
    public const string SectionName = "Swagger";
    public bool Enabled { get; set; }
}

public sealed class RateLimitOptions
{
    public const string SectionName = "RateLimit";
    public int PermitLimit { get; set; } = 300;
    public int WindowSeconds { get; set; } = 60;
}

public sealed class SimulationOptions
{
    public const string SectionName = "Simulation";
    /// <summary>Practice guardrail per simulated order, not a market rule.</summary>
    public decimal MaxOrderUsd { get; set; } = 100_000m;
    public decimal MinOrderUsd { get; set; } = 1m;
    public decimal StartingCashUsd { get; set; } = 1_250m;
}
