// Purpose: named watchlists CRUD + legacy single-watchlist routes kept
// for the existing web client (/watchlist). Symbols validated against
// the simulated catalog; duplicates are de-duplicated, never stored twice.
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class WatchlistEndpoints
{
    private static (List<string>? Symbols, string? Error) NormalizeSymbols(
        SimulationStore store, IReadOnlyList<string>? symbols)
    {
        var normalized = new List<string>();
        foreach (var raw in symbols ?? Array.Empty<string>())
        {
            var asset = store.FindAsset(raw);
            if (asset is null) return (null, $"Unknown simulated asset '{raw}'.");
            if (!normalized.Contains(asset.Symbol)) normalized.Add(asset.Symbol);
        }
        return (normalized, null);
    }

    public static RouteGroupBuilder MapWatchlists(this RouteGroupBuilder api)
    {
        api.MapGet("/watchlists", (SimulationStore store) =>
            {
                lock (store.SyncRoot)
                    return Results.Ok(store.Watchlists.Select(Mapping.Watchlist).ToList());
            }).WithTags("Watchlists").WithSummary("All simulated watchlists.");

        api.MapPost("/watchlists", (CreateWatchlistRequest? request, SimulationStore store) =>
            {
                if (request is null) return Problems.Unprocessable("Watchlist body is required.");
                if (Validate.RequiredText(request.Name, "Name") is { } error)
                    return Problems.Unprocessable(error);
                var (symbols, symbolError) = NormalizeSymbols(store, request.Symbols);
                if (symbolError is not null) return Problems.Unprocessable(symbolError);
                lock (store.SyncRoot)
                {
                    if (store.Watchlists.Any(w =>
                            w.Name.Equals(request.Name!.Trim(), StringComparison.OrdinalIgnoreCase)))
                        return Problems.Conflict($"A watchlist named '{request.Name}' already exists.");
                    var watchlist = new WatchlistEntity
                    {
                        Id = $"watchlist-{Guid.NewGuid():N}"[..22],
                        Name = request.Name!.Trim(), CreatedAtUtc = DateTimeOffset.UtcNow,
                    };
                    watchlist.Symbols.AddRange(symbols!);
                    store.Watchlists.Add(watchlist);
                    return Results.Created($"/api/v1/watchlists/{watchlist.Id}",
                        Mapping.Watchlist(watchlist));
                }
            }).WithTags("Watchlists").WithSummary("Create a watchlist.");

        api.MapGet("/watchlists/{id}", (string id, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var watchlist = store.Watchlists.FirstOrDefault(w => w.Id == id);
                    return watchlist is null
                        ? Problems.NotFound($"Unknown watchlist '{id}'.")
                        : Results.Ok(Mapping.Watchlist(watchlist));
                }
            }).WithTags("Watchlists").WithSummary("One watchlist.");

        api.MapPut("/watchlists/{id}",
            (string id, UpdateWatchlistRequest? request, SimulationStore store) =>
            {
                if (request is null) return Problems.Unprocessable("Watchlist body is required.");
                if (request.Name is not null &&
                    Validate.RequiredText(request.Name, "Name") is { } error)
                    return Problems.Unprocessable(error);
                (List<string>? symbols, string? symbolError) = request.Symbols is null
                    ? (null, null) : NormalizeSymbols(store, request.Symbols);
                if (symbolError is not null) return Problems.Unprocessable(symbolError);
                lock (store.SyncRoot)
                {
                    var watchlist = store.Watchlists.FirstOrDefault(w => w.Id == id);
                    if (watchlist is null) return Problems.NotFound($"Unknown watchlist '{id}'.");
                    if (request.Name is not null) watchlist.Name = request.Name.Trim();
                    if (symbols is not null)
                    {
                        watchlist.Symbols.Clear();
                        watchlist.Symbols.AddRange(symbols);
                    }
                    return Results.Ok(Mapping.Watchlist(watchlist));
                }
            }).WithTags("Watchlists").WithSummary("Rename and/or replace watchlist symbols.");

        api.MapDelete("/watchlists/{id}", (string id, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var watchlist = store.Watchlists.FirstOrDefault(w => w.Id == id);
                    if (watchlist is null) return Problems.NotFound($"Unknown watchlist '{id}'.");
                    store.Watchlists.Remove(watchlist);
                    return Results.NoContent();
                }
            }).WithTags("Watchlists").WithSummary("Delete a watchlist.");

        api.MapPost("/watchlists/{id}/symbols",
            (string id, WatchlistSymbolRequest? request, SimulationStore store) =>
            {
                var asset = store.FindAsset(request?.Symbol);
                if (asset is null)
                    return Problems.Unprocessable($"Unknown simulated asset '{request?.Symbol}'.");
                lock (store.SyncRoot)
                {
                    var watchlist = store.Watchlists.FirstOrDefault(w => w.Id == id);
                    if (watchlist is null) return Problems.NotFound($"Unknown watchlist '{id}'.");
                    if (!watchlist.Symbols.Contains(asset.Symbol))
                        watchlist.Symbols.Add(asset.Symbol);
                    return Results.Ok(Mapping.Watchlist(watchlist));
                }
            }).WithTags("Watchlists").WithSummary("Add a symbol to a watchlist (idempotent).");

        api.MapDelete("/watchlists/{id}/symbols/{symbol}",
            (string id, string symbol, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var watchlist = store.Watchlists.FirstOrDefault(w => w.Id == id);
                    if (watchlist is null) return Problems.NotFound($"Unknown watchlist '{id}'.");
                    watchlist.Symbols.Remove(Validate.NormalizeSymbol(symbol));
                    return Results.Ok(Mapping.Watchlist(watchlist));
                }
            }).WithTags("Watchlists").WithSummary("Remove a symbol from a watchlist.");

        // Legacy single-watchlist surface (first watchlist), kept working.
        api.MapGet("/watchlist", (SimulationStore store) =>
            {
                lock (store.SyncRoot)
                    return Results.Ok(LegacySymbols(store));
            }).WithTags("Watchlists").WithSummary("Legacy: symbols in the primary watchlist.");

        api.MapPut("/watchlist/{symbol}", (string symbol, SimulationStore store) =>
            {
                var asset = store.FindAsset(symbol);
                if (asset is null) return Problems.NotFound($"Unknown simulated asset '{symbol}'.");
                lock (store.SyncRoot)
                {
                    var primary = Primary(store);
                    if (!primary.Symbols.Contains(asset.Symbol)) primary.Symbols.Add(asset.Symbol);
                    return Results.Ok(LegacySymbols(store));
                }
            }).WithTags("Watchlists").WithSummary("Legacy: watch a symbol.");

        api.MapDelete("/watchlist/{symbol}", (string symbol, SimulationStore store) =>
            {
                if (store.FindAsset(symbol) is null)
                    return Problems.NotFound($"Unknown simulated asset '{symbol}'.");
                lock (store.SyncRoot)
                {
                    Primary(store).Symbols.Remove(Validate.NormalizeSymbol(symbol));
                    return Results.Ok(LegacySymbols(store));
                }
            }).WithTags("Watchlists").WithSummary("Legacy: unwatch a symbol.");
        return api;
    }

    private static WatchlistEntity Primary(SimulationStore store)
    {
        if (store.Watchlists.Count == 0)
            store.Watchlists.Add(new WatchlistEntity
            {
                Id = "watchlist-main", Name = "My watchlist",
                CreatedAtUtc = DateTimeOffset.UtcNow,
            });
        return store.Watchlists[0];
    }

    private static List<string> LegacySymbols(SimulationStore store)
        => Primary(store).Symbols.OrderBy(s => s).ToList();
}
