// Purpose: recurring simulated investment plans CRUD + due execution.
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class RecurringEndpoints
{
    private static string? ValidateRequest(
        SimulationStore store, RecurringRequest? request,
        out AssetEntity? asset, out RecurringFrequency frequency)
    {
        asset = null; frequency = RecurringFrequency.Weekly;
        if (request is null) return "Recurring plan body is required.";
        asset = store.FindAsset(request.Symbol);
        if (asset is null) return $"Unknown simulated asset '{request.Symbol}'.";
        if (Validate.PositiveAmount(request.AmountUsd) is { } amountError) return amountError;
        if (!DomainText.TryParseFrequency(request.Frequency, out frequency))
            return "Frequency must be one of: daily, weekly, biweekly, monthly.";
        return null;
    }

    public static RouteGroupBuilder MapRecurring(this RouteGroupBuilder api)
    {
        api.MapGet("/recurring", (SimulationStore store) =>
            {
                lock (store.SyncRoot)
                    return Results.Ok(store.Recurring
                        .OrderBy(r => r.NextRunAtUtc).Select(Mapping.Recurring).ToList());
            }).WithTags("Recurring").WithSummary("Simulated recurring plans.");

        api.MapPost("/recurring", (RecurringRequest? request, SimulationStore store) =>
            {
                if (ValidateRequest(store, request, out var asset, out var frequency) is { } error)
                    return Problems.Unprocessable(error);
                var start = request!.StartAtUtc ?? DateTimeOffset.UtcNow;
                var plan = new RecurringInvestmentEntity
                {
                    Id = $"recurring-{Guid.NewGuid():N}"[..22],
                    Symbol = asset!.Symbol, AmountUsd = request.AmountUsd,
                    Frequency = frequency, IsActive = request.IsActive ?? true,
                    StartAtUtc = start,
                    NextRunAtUtc = RecurringService.NextRunAfter(start, frequency, DateTimeOffset.UtcNow),
                };
                lock (store.SyncRoot) store.Recurring.Add(plan);
                return Results.Created($"/api/v1/recurring/{plan.Id}", Mapping.Recurring(plan));
            }).WithTags("Recurring").WithSummary("Create a simulated recurring plan.");

        api.MapPut("/recurring/{id}",
            (string id, RecurringRequest? request, SimulationStore store) =>
            {
                if (ValidateRequest(store, request, out var asset, out var frequency) is { } error)
                    return Problems.Unprocessable(error);
                lock (store.SyncRoot)
                {
                    var plan = store.Recurring.FirstOrDefault(r => r.Id == id);
                    if (plan is null) return Problems.NotFound($"Unknown recurring plan '{id}'.");
                    plan.Symbol = asset!.Symbol;
                    plan.AmountUsd = request!.AmountUsd;
                    plan.Frequency = frequency;
                    if (request.IsActive is { } active) plan.IsActive = active;
                    if (request.StartAtUtc is { } start) plan.StartAtUtc = start;
                    plan.NextRunAtUtc = RecurringService.NextRunAfter(
                        plan.StartAtUtc, frequency, DateTimeOffset.UtcNow);
                    return Results.Ok(Mapping.Recurring(plan));
                }
            }).WithTags("Recurring").WithSummary("Update a recurring plan; next run recomputed.");

        api.MapDelete("/recurring/{id}", (string id, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var plan = store.Recurring.FirstOrDefault(r => r.Id == id);
                    if (plan is null) return Problems.NotFound($"Unknown recurring plan '{id}'.");
                    store.Recurring.Remove(plan);
                    return Results.NoContent();
                }
            }).WithTags("Recurring").WithSummary("Delete a recurring plan.");

        api.MapPost("/recurring/evaluate",
            (SimulationStore store, RecurringService recurring) =>
                Results.Ok(recurring.ExecuteDue(store, DateTimeOffset.UtcNow)))
            .WithTags("Recurring")
            .WithSummary("Execute due simulated recurring buys now (scheduler tick).");
        return api;
    }
}
