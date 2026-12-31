// Purpose: domain entities and enums for Northstar Invest (simulated).
// Every entity here is fictional practice data. No broker, no real money,
// no real securities. The backend owns this state and defines truth.
namespace Northstar.Api.Domain;

public enum AssetKind { Stock, Etf, Crypto, Bond }
public enum OrderSide { Buy, Sell }
public enum AlertCondition { Above, Below }
public enum RecurringFrequency { Daily, Weekly, Biweekly, Monthly }
public enum NotificationKind { OrderFilled, AlertTriggered, RecurringExecuted, Community, System, Learn }

public static class DomainText
{
    public static string Kind(AssetKind kind) => kind.ToString().ToLowerInvariant();
    public static string Side(OrderSide side) => side.ToString().ToLowerInvariant();
    public static bool TryParseSide(string? text, out OrderSide side)
    {
        side = OrderSide.Buy;
        if (string.Equals(text, "buy", StringComparison.OrdinalIgnoreCase)) { side = OrderSide.Buy; return true; }
        if (string.Equals(text, "sell", StringComparison.OrdinalIgnoreCase)) { side = OrderSide.Sell; return true; }
        return false;
    }
    public static bool TryParseFrequency(string? text, out RecurringFrequency frequency)
    {
        frequency = RecurringFrequency.Weekly;
        return Enum.TryParse(text, ignoreCase: true, out frequency)
               && Enum.IsDefined(frequency);
    }
    public static bool TryParseCondition(string? text, out AlertCondition condition)
    {
        condition = AlertCondition.Above;
        return Enum.TryParse(text, ignoreCase: true, out condition)
               && Enum.IsDefined(condition);
    }
}

/// <summary>A fictional simulated asset. History is oldest-first simulated closes.</summary>
public sealed record AssetEntity(
    string Symbol, string Name, AssetKind Kind, string Category,
    decimal Price, decimal DayChangePct, IReadOnlyList<decimal> History,
    string Blurb, decimal DividendYieldPct, decimal SimulatedMarketCapUsd,
    string RiskLevel, decimal Week52Low, decimal Week52High);

public sealed record HoldingEntity(string Symbol, decimal Shares, decimal AverageCost);

public sealed record OrderEntity(
    string OrderId, string Symbol, OrderSide Side, decimal AmountUsd,
    decimal Shares, decimal Price, string Status, string IdempotencyKey,
    DateTimeOffset PlacedAtUtc, string Source);

public sealed class WatchlistEntity
{
    public required string Id { get; init; }
    public required string Name { get; set; }
    public List<string> Symbols { get; } = new();
    public DateTimeOffset CreatedAtUtc { get; init; }
}

public sealed class RecurringInvestmentEntity
{
    public required string Id { get; init; }
    public required string Symbol { get; set; }
    public decimal AmountUsd { get; set; }
    public RecurringFrequency Frequency { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset StartAtUtc { get; set; }
    public DateTimeOffset NextRunAtUtc { get; set; }
    public DateTimeOffset? LastRunAtUtc { get; set; }
    public int ExecutionCount { get; set; }
}

public sealed class PriceAlertEntity
{
    public required string Id { get; init; }
    public required string Symbol { get; set; }
    public AlertCondition Condition { get; set; }
    public decimal TargetPrice { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsTriggered { get; set; }
    public DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? TriggeredAtUtc { get; set; }
}

public sealed record FeedCommentEntity(
    string Id, string Author, string Body, DateTimeOffset CreatedAtUtc);

public sealed class FeedPostEntity
{
    public required string Id { get; init; }
    public required string Author { get; init; }
    public required string Body { get; init; }
    public string? Symbol { get; init; }
    public HashSet<string> LikedBy { get; } = new(StringComparer.OrdinalIgnoreCase);
    public List<FeedCommentEntity> Comments { get; } = new();
    public DateTimeOffset CreatedAtUtc { get; init; }
    public bool IsSimulatedSeed { get; init; }
}

public sealed record LearnArticleEntity(
    string Slug, string Title, string Category, string Summary,
    IReadOnlyList<string> Body, int ReadingMinutes, IReadOnlyList<string> Tags);

public sealed record GlossaryTermEntity(string Term, string Definition, string Category);

public sealed class ProfileEntity
{
    public string DisplayName { get; set; } = "Practice Investor";
    public string Email { get; set; } = "practice@northstar.example";
    public string RiskTolerance { get; set; } = "moderate";
    public string Goal { get; set; } = "Learn investing with simulated money";
    public bool EmailNotifications { get; set; } = true;
    public bool PriceAlertNotifications { get; set; } = true;
    public bool CommunityNotifications { get; set; } = false;
    public bool DarkMode { get; set; }
    public string Currency { get; set; } = "USD";
    public DateTimeOffset MemberSinceUtc { get; init; } = DateTimeOffset.UtcNow;
}

public sealed record NotificationEntity(
    string Id, NotificationKind Kind, string Title, string Body,
    bool IsRead, DateTimeOffset CreatedAtUtc, string? RelatedSymbol);
