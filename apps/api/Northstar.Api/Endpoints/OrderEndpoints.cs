// Purpose: simulated orders. Idempotency-Key header wins, body is the
// fallback; missing both generates one (single attempt, no retry safety,
// which the summary states). Backend validates cash/holdings/ceiling.
using Northstar.Api.Data;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class OrderEndpoints
{
    public static RouteGroupBuilder MapOrders(this RouteGroupBuilder api)
    {
        api.MapGet("/orders", (SimulationStore store) =>
            {
                lock (store.SyncRoot)
                    return Results.Ok(store.Orders.Select(Mapping.Order).ToList());
            })
            .WithTags("Orders").WithSummary("Simulated order history, newest first.");

        api.MapPost("/orders",
            (OrderRequest? request, HttpRequest http, SimulationStore store,
             OrderService orders, ILogger<Program> logger) =>
            {
                if (request is null)
                    return Problems.Unprocessable(
                        "Order body must include symbol, side ('buy' or 'sell'), and amountUsd.");
                var key = http.Headers["Idempotency-Key"].FirstOrDefault()
                          ?? request.IdempotencyKey
                          ?? Guid.NewGuid().ToString("N");
                var (result, error) = orders.Place(store, request, key);
                if (error is not null)
                {
                    logger.LogInformation("Simulated order rejected: {Reason}", error);
                    return Problems.Unprocessable(error);
                }
                logger.LogInformation(
                    "Simulated {Side} filled: {Symbol} {AmountUsd} USD (order {OrderId})",
                    result!.Side, result.Symbol, result.AmountUsd, result.OrderId);
                return Results.Ok(result);
            })
            .WithTags("Orders")
            .WithSummary("Place a simulated fractional order. Send Idempotency-Key; retries with the same key return the original fill.");
        return api;
    }
}
