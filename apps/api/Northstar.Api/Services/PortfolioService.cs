// Purpose: portfolio valuation math. Pure functions over holdings +
// simulated prices so tests can verify arithmetic without HTTP.
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;

namespace Northstar.Api.Services;

public sealed class PortfolioService
{
    public static decimal MarketValue(HoldingEntity holding, decimal price)
        => Math.Round(holding.Shares * price, 2);
    public static decimal CostBasis(HoldingEntity holding)
        => Math.Round(holding.Shares * holding.AverageCost, 2);
    public static decimal GainLoss(HoldingEntity holding, decimal price)
        => MarketValue(holding, price) - CostBasis(holding);
    public static decimal GainLossPct(HoldingEntity holding, decimal price)
    {
        var basis = CostBasis(holding);
        return basis == 0 ? 0m : Math.Round(GainLoss(holding, price) / basis * 100m, 2);
    }
    public static decimal AllocationPct(decimal value, decimal totalValue)
        => totalValue <= 0 ? 0m : Math.Round(value / totalValue * 100m, 2);

    public PortfolioDto Build(SimulationStore store)
    {
        lock (store.SyncRoot)
        {
            var priced = store.Holdings
                .Select(h => (Holding: h, Asset: store.FindAsset(h.Symbol)))
                .Where(x => x.Asset is not null)
                .Select(x => (x.Holding, Asset: x.Asset!))
                .ToList();
            var holdingsValue = priced.Sum(x => MarketValue(x.Holding, x.Asset.Price));
            var totalValue = store.Cash + holdingsValue;
            var holdings = priced.Select(x =>
            {
                var value = MarketValue(x.Holding, x.Asset.Price);
                return new HoldingDto(
                    x.Holding.Symbol, x.Asset.Name, x.Holding.Shares,
                    x.Holding.AverageCost, x.Asset.Price, value,
                    CostBasis(x.Holding), GainLoss(x.Holding, x.Asset.Price),
                    GainLossPct(x.Holding, x.Asset.Price),
                    AllocationPct(value, totalValue));
            }).OrderByDescending(h => h.MarketValue).ToList();
            var costBasis = holdings.Sum(h => h.CostBasis);
            var gain = holdingsValue - costBasis;
            return new PortfolioDto(
                Math.Round(store.Cash, 2), holdings, holdingsValue,
                Math.Round(totalValue, 2), costBasis, gain,
                costBasis == 0 ? 0m : Math.Round(gain / costBasis * 100m, 2),
                IsSimulated: true);
        }
    }
}
