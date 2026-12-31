// Purpose: health endpoints. Reports simulated mode honestly.
using Northstar.Api.Data;
using Northstar.Api.Dtos;

namespace Northstar.Api.Endpoints;

public static class HealthEndpoints
{
    public static RouteGroupBuilder MapHealth(this RouteGroupBuilder api)
    {
        api.MapGet("/health", (SimulationStore store) => Results.Ok(
                new HealthDto("ok", "simulated", "v1", DateTimeOffset.UtcNow, store.Assets.Count)))
            .WithTags("Health").WithSummary("Health check; reports simulated mode.");
        return api;
    }
}
