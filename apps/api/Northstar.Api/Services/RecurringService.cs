// Purpose: recurring-investment scheduling logic (next-run math, due
// detection, execution through the same OrderService rules as manual
// orders — no duplicate validation path).
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;

namespace Northstar.Api.Services;

public sealed class RecurringService(OrderService orders)
{
    public static DateTimeOffset NextRun(DateTimeOffset from, RecurringFrequency frequency)
        => frequency switch
        {
            RecurringFrequency.Daily => from.AddDays(1),
            RecurringFrequency.Weekly => from.AddDays(7),
            RecurringFrequency.Biweekly => from.AddDays(14),
            RecurringFrequency.Monthly => from.AddMonths(1),
            _ => from.AddDays(7),
        };

    /// <summary>First run strictly after <paramref name="now"/>, stepping
    /// from the anchor so a long pause does not burst-execute missed runs.</summary>
    public static DateTimeOffset NextRunAfter(
        DateTimeOffset anchor, RecurringFrequency frequency, DateTimeOffset now)
    {
        var next = anchor;
        var guard = 0;
        while (next <= now && guard++ < 10_000) next = NextRun(next, frequency);
        return next;
    }

    public static bool IsDue(RecurringInvestmentEntity plan, DateTimeOffset now)
        => plan.IsActive && plan.NextRunAtUtc <= now;

    public sealed record ExecutionResult(
        string PlanId, bool Executed, string? OrderId, string? Error);

    /// <summary>Executes every due active plan once (simulated buy),
    /// advancing its schedule. Insufficient cash is reported, not hidden,
    /// and the schedule still advances so one failure cannot wedge it.</summary>
    public IReadOnlyList<ExecutionResult> ExecuteDue(SimulationStore store, DateTimeOffset now)
    {
        List<RecurringInvestmentEntity> due;
        lock (store.SyncRoot)
            due = store.Recurring.Where(p => IsDue(p, now)).ToList();

        var results = new List<ExecutionResult>();
        foreach (var plan in due)
        {
            var key = $"recurring:{plan.Id}:{plan.NextRunAtUtc:yyyyMMddHHmmss}";
            var (result, error) = orders.Place(store,
                new OrderRequest(plan.Symbol, "buy", plan.AmountUsd, key),
                key, source: "recurring");
            lock (store.SyncRoot)
            {
                plan.LastRunAtUtc = now;
                if (error is null) plan.ExecutionCount++;
                plan.NextRunAtUtc = NextRunAfter(plan.NextRunAtUtc, plan.Frequency, now);
                if (error is not null)
                    store.AddNotification(NotificationKind.RecurringExecuted,
                        $"Recurring buy skipped: {plan.Symbol}",
                        $"Simulated recurring buy did not execute: {error}", plan.Symbol);
            }
            results.Add(new ExecutionResult(plan.Id, error is null, result?.OrderId, error));
        }
        return results;
    }
}
