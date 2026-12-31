// Purpose: search/filter/sort over the simulated catalog.
using Northstar.Api.Data;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class SearchEndpoints
{
    public static RouteGroupBuilder MapSearch(this RouteGroupBuilder api)
    {
        api.MapGet("/search",
            (string? q, string? category, string? sort,
             SimulationStore store, SearchService search) =>
            {
                var normalizedSort = (sort ?? "symbol").ToLowerInvariant();
                if (!SearchService.Sorts.Contains(normalizedSort))
                    return Problems.Unprocessable(
                        $"sort must be one of: {string.Join(", ", SearchService.Sorts)}.");
                var results = search.Search(store.Assets, q, category, normalizedSort);
                return Results.Ok(new SearchResultDto(
                    q ?? string.Empty, category, normalizedSort, results.Count,
                    results.Select(Mapping.Asset).ToList(), IsSimulated: true));
            })
            .WithTags("Search")
            .WithSummary("Search simulated assets by text, category/kind, and sort.");
        return api;
    }
}
