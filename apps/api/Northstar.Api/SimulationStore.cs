// Purpose: in-memory simulated store. The backend defines truth for
// cash, holdings, watchlist, and order fills. State resets on restart,
// which is intentional for a practice app and stated in the README.
// A production version would swap this for PostgreSQL behind the same
// interface; order validation and idempotency rules would not change.
using System.Collections.Concurrent;

namespace Northstar.Api;

public sealed class SimulationStore
{
    /// <summary>Simulated per-order ceiling; a practice guardrail, not a market rule.</summary>
    public const decimal MaxOrderUsd = 100_000m;

    private readonly object _gate = new();
    private readonly List<Asset> _assets = SeedAssets();
    private readonly List<Holding> _holdings = new()
    {
        new("MKTX", 4.25m, 221.40m),
        new("NOVA", 6.50m, 104.20m),
        new("BNDX", 8.00m, 97.10m),
        new("DIVX", 3.75m, 71.90m),
    };
    private readonly HashSet<string> _watchlist = new() { "ORBT", "SOLR", "COIN", "ATLS" };
    private readonly ConcurrentDictionary<string, OrderResult> _ordersByKey = new();
    private decimal _cash = 1250.00m;

    public IReadOnlyList<Asset> Assets => _assets;
    public Asset? Find(string symbol) =>
        _assets.FirstOrDefault(a => a.Symbol.Equals(symbol, StringComparison.OrdinalIgnoreCase));

    public Portfolio Portfolio
    {
        get { lock (_gate) return new Portfolio(_cash, _holdings.ToList()); }
    }

    public IReadOnlyList<string> Watchlist
    {
        get { lock (_gate) return _watchlist.OrderBy(s => s).ToList(); }
    }

    public bool SetWatched(string symbol, bool watched)
    {
        if (Find(symbol) is null) return false;
        lock (_gate)
        {
            if (watched) _watchlist.Add(symbol.ToUpperInvariant());
            else _watchlist.Remove(symbol.ToUpperInvariant());
        }
        return true;
    }

    /// <summary>
    /// Validates and fills a simulated fractional order. Replaying the
    /// same idempotency key returns the original result, never a second fill.
    /// </summary>
    public (OrderResult? Result, string? Error) PlaceOrder(OrderRequest request, string key)
    {
        if (_ordersByKey.TryGetValue(key, out var existing)) return (existing, null);

        if (string.IsNullOrWhiteSpace(request.Symbol))
            return (null, "Symbol is required.");
        var asset = Find(request.Symbol);
        if (asset is null) return (null, $"Unknown simulated asset '{request.Symbol}'.");
        var side = string.IsNullOrWhiteSpace(request.Side) ? string.Empty : request.Side.ToLowerInvariant();
        if (side is not ("buy" or "sell")) return (null, "Side must be 'buy' or 'sell'.");
        if (request.AmountUsd <= 0) return (null, "Amount must be greater than $0.");
        if (request.AmountUsd > MaxOrderUsd)
            return (null, $"Amount exceeds the simulated per-order limit of ${MaxOrderUsd:N0}.");

        lock (_gate)
        {
            // Re-check inside the lock so concurrent retries fill once.
            if (_ordersByKey.TryGetValue(key, out existing)) return (existing, null);

            var shares = request.AmountUsd / asset.Price;
            var index = _holdings.FindIndex(h => h.Symbol == asset.Symbol);

            if (side == "buy")
            {
                if (request.AmountUsd > _cash)
                    return (null, "Amount exceeds available simulated cash.");
                _cash -= request.AmountUsd;
                if (index >= 0)
                {
                    var held = _holdings[index];
                    var totalShares = held.Shares + shares;
                    var average = (held.Shares * held.AverageCost + request.AmountUsd) / totalShares;
                    _holdings[index] = held with { Shares = totalShares, AverageCost = average };
                }
                else
                {
                    _holdings.Add(new Holding(asset.Symbol, shares, asset.Price));
                }
            }
            else
            {
                var heldValue = index >= 0 ? _holdings[index].Shares * asset.Price : 0m;
                if (request.AmountUsd > heldValue + 0.005m)
                    return (null, "Amount exceeds the value held in this asset.");
                _cash += request.AmountUsd;
                var remaining = _holdings[index].Shares - shares;
                if (remaining <= 0.000001m) _holdings.RemoveAt(index);
                else _holdings[index] = _holdings[index] with { Shares = remaining };
            }

            var result = new OrderResult(
                OrderId: $"sim-{Guid.NewGuid():N}"[..16],
                Symbol: asset.Symbol, Side: side, AmountUsd: request.AmountUsd,
                Shares: Math.Round(shares, 6), Price: asset.Price,
                Status: "filled-simulated", IdempotencyKey: key);
            _ordersByKey[key] = result;
            return (result, null);
        }
    }

    // Deterministic simulated catalog, mirrored by the web demo fallback.
    private static List<Asset> SeedAssets() => new()
    {
        Make("NOVA", "Nova Semiconductor", "stock", 118m, 0.004m, "Fictional chip designer used for practice orders."),
        Make("ATLS", "Atlas Cloud Systems", "stock", 84m, 0.002m, "Fictional cloud infrastructure company."),
        Make("GRDN", "Garden Grocers", "stock", 46m, 0.001m, "Fictional regional grocery chain."),
        Make("SOLR", "Solara Energy", "stock", 62m, -0.001m, "Fictional solar installer and battery maker."),
        Make("ORBT", "Orbital Dynamics", "stock", 210m, 0.003m, "Fictional satellite and launch services firm."),
        Make("BNDX", "Northstar Bond Index", "bond", 98m, 0.0002m, "Simulated broad bond index fund."),
        Make("MKTX", "Northstar Total Market", "etf", 240m, 0.0015m, "Simulated total-market index ETF."),
        Make("DIVX", "Northstar Dividend", "etf", 76m, 0.0008m, "Simulated dividend-focused ETF."),
        Make("COIN", "Comet Coin", "crypto", 3200m, 0.006m, "Fictional crypto asset, simulated prices only."),
        Make("WAVE", "Wavefront Health", "stock", 54m, -0.002m, "Fictional digital health platform."),
    };

    private static Asset Make(string symbol, string name, string kind,
        decimal start, decimal drift, string blurb)
    {
        var history = new List<decimal>();
        var value = start;
        var seed = (int)(start * 100) % 997;
        for (var i = 0; i < 40; i++)
        {
            seed = (seed * 37 + 11) % 997;
            var wave = ((seed % 21) - 10) / 1000m;
            value = Math.Max(1m, value * (1m + drift + wave));
            history.Add(Math.Round(value, 2));
        }
        var price = history[^1];
        var change = Math.Round((price - history[^2]) / history[^2] * 100m, 2);
        return new Asset(symbol, name, kind, price, change, history, blurb);
    }
}
