// Purpose: simulated order validation + fill. Backend defines truth:
// cash/holdings are checked here, never trusted from the client.
// Idempotency: same key returns the original fill, never a second one.
using Microsoft.Extensions.Options;
using Northstar.Api.Configuration;
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;

namespace Northstar.Api.Services;

public sealed class OrderService(IOptions<SimulationOptions> options)
{
    private readonly SimulationOptions _options = options.Value;

    public (OrderResult? Result, string? Error) Place(
        SimulationStore store, OrderRequest request, string idempotencyKey,
        string source = "manual")
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey))
            return (null, "Idempotency-Key is required so retries cannot double-fill.");
        if (string.IsNullOrWhiteSpace(request.Symbol))
            return (null, "Symbol is required.");
        var asset = store.FindAsset(request.Symbol);
        if (asset is null)
            return (null, $"Unknown simulated asset '{request.Symbol}'.");
        if (!DomainText.TryParseSide(request.Side, out var side))
            return (null, "Side must be 'buy' or 'sell'.");
        if (request.AmountUsd < _options.MinOrderUsd)
            return (null, $"Amount must be at least ${_options.MinOrderUsd:N2} (simulated minimum).");
        if (request.AmountUsd > _options.MaxOrderUsd)
            return (null, $"Amount exceeds the simulated per-order limit of ${_options.MaxOrderUsd:N0}.");

        lock (store.SyncRoot)
        {
            if (store.OrdersByIdempotencyKey.TryGetValue(idempotencyKey, out var existing))
                return (Mapping.Order(existing), null);

            var shares = request.AmountUsd / asset.Price;
            var index = store.Holdings.FindIndex(h => h.Symbol == asset.Symbol);

            if (side == OrderSide.Buy)
            {
                if (request.AmountUsd > store.Cash)
                    return (null, "Amount exceeds available simulated cash.");
                store.Cash = Math.Round(store.Cash - request.AmountUsd, 2);
                if (index >= 0)
                {
                    var held = store.Holdings[index];
                    var totalShares = held.Shares + shares;
                    var average = (held.Shares * held.AverageCost + request.AmountUsd) / totalShares;
                    store.Holdings[index] = held with
                    { Shares = Math.Round(totalShares, 6), AverageCost = Math.Round(average, 4) };
                }
                else
                {
                    store.Holdings.Add(new HoldingEntity(
                        asset.Symbol, Math.Round(shares, 6), asset.Price));
                }
            }
            else
            {
                var heldValue = index >= 0 ? store.Holdings[index].Shares * asset.Price : 0m;
                if (request.AmountUsd > heldValue + 0.005m)
                    return (null, "Amount exceeds the value held in this asset.");
                store.Cash = Math.Round(store.Cash + request.AmountUsd, 2);
                var remaining = store.Holdings[index].Shares - shares;
                if (remaining <= 0.000001m) store.Holdings.RemoveAt(index);
                else store.Holdings[index] = store.Holdings[index] with
                    { Shares = Math.Round(remaining, 6) };
            }

            var order = new OrderEntity(
                OrderId: $"sim-{Guid.NewGuid():N}"[..16],
                Symbol: asset.Symbol, Side: side, AmountUsd: request.AmountUsd,
                Shares: Math.Round(shares, 6), Price: asset.Price,
                Status: "filled-simulated", IdempotencyKey: idempotencyKey,
                PlacedAtUtc: DateTimeOffset.UtcNow, Source: source);
            store.Orders.Insert(0, order);
            store.OrdersByIdempotencyKey[idempotencyKey] = order;
            store.AddNotification(NotificationKind.OrderFilled,
                $"Simulated {DomainText.Side(side)} filled",
                $"{DomainText.Side(side)} ${request.AmountUsd:N2} of {asset.Symbol} at simulated ${asset.Price:N2}.",
                asset.Symbol);
            return (Mapping.Order(order), null);
        }
    }
}
