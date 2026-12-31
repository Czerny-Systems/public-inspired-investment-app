// Purpose: asset search/filter/sort over the simulated catalog.
using Northstar.Api.Domain;

namespace Northstar.Api.Services;

public sealed class SearchService
{
    public static readonly string[] Sorts =
        { "symbol", "name", "price-asc", "price-desc", "change-desc", "change-asc" };

    public IReadOnlyList<AssetEntity> Search(
        IEnumerable<AssetEntity> assets, string? query, string? category, string? sort)
    {
        var q = (query ?? string.Empty).Trim();
        var results = assets.Where(a =>
            (q.Length == 0
             || a.Symbol.Contains(q, StringComparison.OrdinalIgnoreCase)
             || a.Name.Contains(q, StringComparison.OrdinalIgnoreCase)
             || a.Category.Contains(q, StringComparison.OrdinalIgnoreCase)
             || a.Blurb.Contains(q, StringComparison.OrdinalIgnoreCase))
            && (string.IsNullOrWhiteSpace(category)
                || a.Category.Equals(category, StringComparison.OrdinalIgnoreCase)
                || DomainText.Kind(a.Kind).Equals(category, StringComparison.OrdinalIgnoreCase)));

        return (sort ?? "symbol").ToLowerInvariant() switch
        {
            "name" => results.OrderBy(a => a.Name).ToList(),
            "price-asc" => results.OrderBy(a => a.Price).ToList(),
            "price-desc" => results.OrderByDescending(a => a.Price).ToList(),
            "change-desc" => results.OrderByDescending(a => a.DayChangePct).ToList(),
            "change-asc" => results.OrderBy(a => a.DayChangePct).ToList(),
            _ => results.OrderBy(a => a.Symbol).ToList(),
        };
    }
}
