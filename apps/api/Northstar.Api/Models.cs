// Purpose: API contracts for the simulated market. All prices are
// invented practice data; nothing here connects to a real broker.
namespace Northstar.Api;

public sealed record Asset(
    string Symbol, string Name, string Kind, decimal Price,
    decimal DayChangePct, IReadOnlyList<decimal> History, string Blurb);

public sealed record Holding(string Symbol, decimal Shares, decimal AverageCost);

public sealed record Portfolio(decimal Cash, IReadOnlyList<Holding> Holdings);

public sealed record OrderRequest(
    string Symbol, string Side, decimal AmountUsd, string? IdempotencyKey);

public sealed record OrderResult(
    string OrderId, string Symbol, string Side, decimal AmountUsd,
    decimal Shares, decimal Price, string Status, string IdempotencyKey);
