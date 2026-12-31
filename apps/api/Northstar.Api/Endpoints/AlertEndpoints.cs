// Purpose: simulated price alerts CRUD + evaluation.
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class AlertEndpoints
{
    private static string? ValidateRequest(
        SimulationStore store, AlertRequest? request,
        out AssetEntity? asset, out AlertCondition condition)
    {
        asset = null; condition = AlertCondition.Above;
        if (request is null) return "Alert body is required.";
        asset = store.FindAsset(request.Symbol);
        if (asset is null) return $"Unknown simulated asset '{request.Symbol}'.";
        if (!DomainText.TryParseCondition(request.Condition, out condition))
            return "Condition must be 'above' or 'below'.";
        if (request.TargetPrice <= 0) return "Target price must be greater than $0.";
        return null;
    }

    public static RouteGroupBuilder MapAlerts(this RouteGroupBuilder api)
    {
        api.MapGet("/alerts", (SimulationStore store) =>
            {
                lock (store.SyncRoot)
                    return Results.Ok(store.Alerts
                        .OrderByDescending(a => a.CreatedAtUtc)
                        .Select(a => Mapping.Alert(a, store.FindAsset(a.Symbol)?.Price ?? 0m))
                        .ToList());
            }).WithTags("Alerts").WithSummary("Simulated price alerts.");

        api.MapPost("/alerts", (AlertRequest? request, SimulationStore store) =>
            {
                if (ValidateRequest(store, request, out var asset, out var condition) is { } error)
                    return Problems.Unprocessable(error);
                var alert = new PriceAlertEntity
                {
                    Id = $"alert-{Guid.NewGuid():N}"[..20],
                    Symbol = asset!.Symbol, Condition = condition,
                    TargetPrice = request!.TargetPrice,
                    IsActive = request.IsActive ?? true,
                    CreatedAtUtc = DateTimeOffset.UtcNow,
                };
                lock (store.SyncRoot) store.Alerts.Add(alert);
                return Results.Created($"/api/v1/alerts/{alert.Id}",
                    Mapping.Alert(alert, asset.Price));
            }).WithTags("Alerts").WithSummary("Create a simulated price alert.");

        api.MapPut("/alerts/{id}", (string id, AlertRequest? request, SimulationStore store) =>
            {
                if (ValidateRequest(store, request, out var asset, out var condition) is { } error)
                    return Problems.Unprocessable(error);
                lock (store.SyncRoot)
                {
                    var alert = store.Alerts.FirstOrDefault(a => a.Id == id);
                    if (alert is null) return Problems.NotFound($"Unknown alert '{id}'.");
                    alert.Symbol = asset!.Symbol;
                    alert.Condition = condition;
                    alert.TargetPrice = request!.TargetPrice;
                    if (request.IsActive is { } active) alert.IsActive = active;
                    // Editing re-arms a triggered alert.
                    alert.IsTriggered = false;
                    alert.TriggeredAtUtc = null;
                    return Results.Ok(Mapping.Alert(alert, asset.Price));
                }
            }).WithTags("Alerts").WithSummary("Update (and re-arm) a price alert.");

        api.MapDelete("/alerts/{id}", (string id, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var alert = store.Alerts.FirstOrDefault(a => a.Id == id);
                    if (alert is null) return Problems.NotFound($"Unknown alert '{id}'.");
                    store.Alerts.Remove(alert);
                    return Results.NoContent();
                }
            }).WithTags("Alerts").WithSummary("Delete a price alert.");

        api.MapPost("/alerts/evaluate", (SimulationStore store, AlertService alerts) =>
                Results.Ok(alerts.Evaluate(store, DateTimeOffset.UtcNow)))
            .WithTags("Alerts")
            .WithSummary("Evaluate active alerts against simulated prices; triggered alerts notify once.");
        return api;
    }
}
