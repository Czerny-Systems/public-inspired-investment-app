// Purpose: simulated asset catalog, detail, and price history.
using Northstar.Api.Data;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class AssetEndpoints
{
    public static RouteGroupBuilder MapAssets(this RouteGroupBuilder api)
    {
        api.MapGet("/assets", (SimulationStore store) =>
                Results.Ok(store.Assets.OrderBy(a => a.Symbol).Select(Mapping.Asset).ToList()))
            .WithTags("Assets").WithSummary("Simulated asset catalog with price history.");

        api.MapGet("/assets/{symbol}", (string symbol, SimulationStore store) =>
                store.FindAsset(symbol) is { } asset
                    ? Results.Ok(Mapping.Asset(asset))
                    : Problems.NotFound($"Unknown simulated asset '{symbol}'."))
            .WithTags("Assets").WithSummary("One simulated asset; 404 if unknown.");

        api.MapGet("/assets/{symbol}/history",
            (string symbol, string? range, SimulationStore store) =>
            {
                var asset = store.FindAsset(symbol);
                if (asset is null)
                    return Problems.NotFound($"Unknown simulated asset '{symbol}'.");
                var normalized = (range ?? "ALL").ToUpperInvariant();
                if (normalized is not ("1W" or "1M" or "3M" or "ALL"))
                    return Problems.Unprocessable("range must be one of: 1W, 1M, 3M, ALL.");
                var window = PricingService.Window(asset.History, normalized);
                var points = window.Select((close, i) => new PricePointDto(i, close)).ToList();
                return Results.Ok(new AssetHistoryDto(
                    asset.Symbol, normalized, IsSimulated: true, points,
                    PricingService.ChangePct(window[0], window[^1]),
                    window.Max(), window.Min()));
            })
            .WithTags("Assets").WithSummary("Simulated price history window (1W/1M/3M/ALL).");
        return api;
    }
}
