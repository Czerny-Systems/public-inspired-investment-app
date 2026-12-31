// Purpose: in-app notifications (simulated account).
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class NotificationEndpoints
{
    public static RouteGroupBuilder MapNotifications(this RouteGroupBuilder api)
    {
        api.MapGet("/notifications", (bool? unreadOnly, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                    return Results.Ok(store.Notifications
                        .Where(n => unreadOnly != true || !n.IsRead)
                        .OrderByDescending(n => n.CreatedAtUtc)
                        .Select(Mapping.Notification).ToList());
            }).WithTags("Notifications").WithSummary("Notifications, newest first.");

        api.MapPost("/notifications/{id}/read", (string id, SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    var index = store.Notifications.FindIndex(n => n.Id == id);
                    if (index < 0) return Problems.NotFound($"Unknown notification '{id}'.");
                    store.Notifications[index] = store.Notifications[index] with { IsRead = true };
                    return Results.Ok(Mapping.Notification(store.Notifications[index]));
                }
            }).WithTags("Notifications").WithSummary("Mark one notification read.");

        api.MapPost("/notifications/read-all", (SimulationStore store) =>
            {
                lock (store.SyncRoot)
                {
                    for (var i = 0; i < store.Notifications.Count; i++)
                        store.Notifications[i] = store.Notifications[i] with { IsRead = true };
                    return Results.Ok(store.Notifications
                        .OrderByDescending(n => n.CreatedAtUtc)
                        .Select(Mapping.Notification).ToList());
                }
            }).WithTags("Notifications").WithSummary("Mark all notifications read.");
        return api;
    }
}
