// Purpose: thread-safe in-memory simulated store (repository layer).
// Backend defines truth for cash, holdings, orders, watchlists, alerts,
// recurring plans, feed, profile, and notifications. State resets on
// restart by design for a practice app; a production build would swap
// this class for PostgreSQL behind the same service calls, with the
// validation/idempotency rules unchanged. All mutation happens under
// SyncRoot; services hold the lock across read-check-write sequences.
using Microsoft.Extensions.Options;
using Northstar.Api.Configuration;
using Northstar.Api.Domain;
using Northstar.Api.Services;

namespace Northstar.Api.Data;

public sealed class SimulationStore
{
    public object SyncRoot { get; } = new();
    public decimal Cash { get; set; }
    public List<AssetEntity> Assets { get; }
    public List<HoldingEntity> Holdings { get; } = SeedData.Holdings();
    public List<OrderEntity> Orders { get; } = new();
    public Dictionary<string, OrderEntity> OrdersByIdempotencyKey { get; } =
        new(StringComparer.Ordinal);
    public List<WatchlistEntity> Watchlists { get; } = new();
    public List<RecurringInvestmentEntity> Recurring { get; } = new();
    public List<PriceAlertEntity> Alerts { get; } = new();
    public List<FeedPostEntity> Posts { get; }
    public List<LearnArticleEntity> Articles { get; } = SeedData.Articles();
    public List<GlossaryTermEntity> Glossary { get; } = SeedData.Glossary();
    public List<NotificationEntity> Notifications { get; }
    public ProfileEntity Profile { get; } = new();

    public SimulationStore(PricingService pricing, IOptions<SimulationOptions> options)
    {
        var now = DateTimeOffset.UtcNow;
        Cash = options.Value.StartingCashUsd;
        Assets = SeedData.Assets(pricing);
        Posts = SeedData.FeedPosts(now);
        Notifications = SeedData.Notifications(now);

        var main = new WatchlistEntity
        { Id = "watchlist-main", Name = "My watchlist", CreatedAtUtc = now.AddDays(-7) };
        main.Symbols.AddRange(new[] { "ORBT", "SOLR", "COIN", "ATLS" });
        var income = new WatchlistEntity
        { Id = "watchlist-income", Name = "Income ideas (simulated)", CreatedAtUtc = now.AddDays(-3) };
        income.Symbols.AddRange(new[] { "DIVX", "BNDX", "GRDN" });
        Watchlists.AddRange(new[] { main, income });

        Recurring.Add(new RecurringInvestmentEntity
        {
            Id = "recurring-seed-1", Symbol = "MKTX", AmountUsd = 25m,
            Frequency = RecurringFrequency.Weekly, IsActive = true,
            StartAtUtc = now.AddDays(-14), NextRunAtUtc = now.AddDays(7),
            LastRunAtUtc = now, ExecutionCount = 2,
        });

        var nova = FindAsset("NOVA")!;
        Alerts.Add(new PriceAlertEntity
        {
            Id = "alert-seed-1", Symbol = "NOVA", Condition = AlertCondition.Below,
            TargetPrice = Math.Round(nova.Price * 0.90m, 2), IsActive = true,
            CreatedAtUtc = now.AddDays(-2),
        });
    }

    public AssetEntity? FindAsset(string? symbol) =>
        symbol is null
            ? null
            : Assets.FirstOrDefault(a =>
                a.Symbol.Equals(symbol.Trim(), StringComparison.OrdinalIgnoreCase));

    /// <summary>Caller must hold SyncRoot (or accept a best-effort append).</summary>
    public void AddNotification(NotificationKind kind, string title, string body, string? symbol = null)
    {
        Notifications.Insert(0, new NotificationEntity(
            $"note-{Guid.NewGuid():N}"[..20], kind, title, body, false,
            DateTimeOffset.UtcNow, symbol));
    }
}
