// Purpose: price-alert evaluation against simulated prices.
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;

namespace Northstar.Api.Services;

public sealed class AlertService
{
    public static bool IsTriggered(AlertCondition condition, decimal target, decimal price)
        => condition == AlertCondition.Above ? price >= target : price <= target;

    /// <summary>Evaluates active untriggered alerts; newly triggered ones
    /// create a notification and stop re-firing (one-shot semantics).</summary>
    public AlertEvaluationDto Evaluate(SimulationStore store, DateTimeOffset now)
    {
        lock (store.SyncRoot)
        {
            var active = store.Alerts.Where(a => a.IsActive && !a.IsTriggered).ToList();
            var newly = new List<AlertDto>();
            foreach (var alert in active)
            {
                var asset = store.FindAsset(alert.Symbol);
                if (asset is null) continue;
                if (!IsTriggered(alert.Condition, alert.TargetPrice, asset.Price)) continue;
                alert.IsTriggered = true;
                alert.TriggeredAtUtc = now;
                store.AddNotification(NotificationKind.AlertTriggered,
                    $"Price alert: {alert.Symbol}",
                    $"Simulated {alert.Symbol} is ${asset.Price:N2}, crossing your " +
                    $"{alert.Condition.ToString().ToLowerInvariant()} ${alert.TargetPrice:N2} alert.",
                    alert.Symbol);
                newly.Add(Mapping.Alert(alert, asset.Price));
            }
            return new AlertEvaluationDto(active.Count, newly.Count, newly, IsSimulated: true);
        }
    }
}
