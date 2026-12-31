// Purpose: deterministic simulated pricing. Seeded RNG so every run and
// every test sees identical fictional history. Labelled simulated always.
namespace Northstar.Api.Services;

public sealed class PricingService
{
    public const int DefaultHistoryPoints = 90;

    /// <summary>Stable seed from a symbol (string.GetHashCode is randomized; never use it).</summary>
    public static int StableSeed(string symbol)
    {
        unchecked
        {
            var hash = 17;
            foreach (var ch in symbol.ToUpperInvariant()) hash = hash * 31 + ch;
            return Math.Abs(hash == int.MinValue ? 0 : hash);
        }
    }

    public IReadOnlyList<decimal> GenerateHistory(
        string symbol, decimal startPrice, decimal dailyDrift, decimal volatility,
        int points = DefaultHistoryPoints)
    {
        if (points < 2) throw new ArgumentOutOfRangeException(nameof(points), "Need at least 2 points.");
        if (startPrice <= 0) throw new ArgumentOutOfRangeException(nameof(startPrice));
        var rng = new Random(StableSeed(symbol));
        var history = new List<decimal>(points);
        var value = startPrice;
        for (var i = 0; i < points; i++)
        {
            // Uniform shock in [-volatility, +volatility] plus drift.
            var shock = (decimal)(rng.NextDouble() * 2.0 - 1.0) * volatility;
            value = Math.Max(0.50m, value * (1m + dailyDrift + shock));
            history.Add(Math.Round(value, 2));
        }
        return history;
    }

    public static decimal ChangePct(decimal from, decimal to)
        => from == 0 ? 0m : Math.Round((to - from) / from * 100m, 2);

    public static decimal DayChangePct(IReadOnlyList<decimal> history)
        => history.Count < 2 ? 0m : ChangePct(history[^2], history[^1]);

    /// <summary>Range windows over simulated history: 1W/1M/3M/ALL (points = trading days).</summary>
    public static IReadOnlyList<decimal> Window(IReadOnlyList<decimal> history, string? range)
    {
        var take = (range ?? "ALL").ToUpperInvariant() switch
        {
            "1W" => 7,
            "1M" => 30,
            "3M" => 90,
            _ => history.Count,
        };
        return history.Skip(Math.Max(0, history.Count - take)).ToList();
    }
}
