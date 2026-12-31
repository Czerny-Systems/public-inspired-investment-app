// Purpose: request/response contracts for /api/v1. Mirrored by
// packages/shared TypeScript types. All money/prices are simulated USD.
// String fields (kind/side/status) keep JSON stable for every client.
namespace Northstar.Api.Dtos;

public sealed record AssetDto(
    string Symbol, string Name, string Kind, string Category, decimal Price,
    decimal DayChangePct, IReadOnlyList<decimal> History, string Blurb,
    decimal DividendYieldPct, decimal SimulatedMarketCapUsd, string RiskLevel,
    decimal Week52Low, decimal Week52High, bool IsSimulated);

public sealed record PricePointDto(int Index, decimal Close);
public sealed record AssetHistoryDto(
    string Symbol, string Range, bool IsSimulated, IReadOnlyList<PricePointDto> Points,
    decimal ChangePct, decimal High, decimal Low);

public sealed record HoldingDto(
    string Symbol, string Name, decimal Shares, decimal AverageCost,
    decimal CurrentPrice, decimal MarketValue, decimal CostBasis,
    decimal UnrealizedGainLoss, decimal UnrealizedGainLossPct, decimal AllocationPct);

public sealed record PortfolioDto(
    decimal Cash, IReadOnlyList<HoldingDto> Holdings, decimal HoldingsValue,
    decimal TotalValue, decimal TotalCostBasis, decimal UnrealizedGainLoss,
    decimal UnrealizedGainLossPct, bool IsSimulated);

/// <summary>Back-compat simple holding shape used by older clients/tests.</summary>
public sealed record SimpleHoldingDto(string Symbol, decimal Shares, decimal AverageCost);

public sealed record OrderRequest(
    string? Symbol, string? Side, decimal AmountUsd, string? IdempotencyKey);

public sealed record OrderResult(
    string OrderId, string Symbol, string Side, decimal AmountUsd,
    decimal Shares, decimal Price, string Status, string IdempotencyKey,
    DateTimeOffset PlacedAtUtc, string Source, bool IsSimulated);

public sealed record WatchlistDto(
    string Id, string Name, IReadOnlyList<string> Symbols, DateTimeOffset CreatedAtUtc);
public sealed record CreateWatchlistRequest(string? Name, IReadOnlyList<string>? Symbols);
public sealed record UpdateWatchlistRequest(string? Name, IReadOnlyList<string>? Symbols);
public sealed record WatchlistSymbolRequest(string? Symbol);

public sealed record RecurringDto(
    string Id, string Symbol, decimal AmountUsd, string Frequency, bool IsActive,
    DateTimeOffset StartAtUtc, DateTimeOffset NextRunAtUtc,
    DateTimeOffset? LastRunAtUtc, int ExecutionCount, bool IsSimulated);
public sealed record RecurringRequest(
    string? Symbol, decimal AmountUsd, string? Frequency,
    DateTimeOffset? StartAtUtc, bool? IsActive);

public sealed record AlertDto(
    string Id, string Symbol, string Condition, decimal TargetPrice,
    decimal CurrentPrice, bool IsActive, bool IsTriggered,
    DateTimeOffset CreatedAtUtc, DateTimeOffset? TriggeredAtUtc, bool IsSimulated);
public sealed record AlertRequest(
    string? Symbol, string? Condition, decimal TargetPrice, bool? IsActive);
public sealed record AlertEvaluationDto(
    int Evaluated, int NewlyTriggered, IReadOnlyList<AlertDto> Triggered, bool IsSimulated);

public sealed record FeedCommentDto(
    string Id, string Author, string Body, DateTimeOffset CreatedAtUtc);
public sealed record FeedPostDto(
    string Id, string Author, string Body, string? Symbol, int LikeCount,
    bool LikedByMe, IReadOnlyList<FeedCommentDto> Comments,
    DateTimeOffset CreatedAtUtc, bool IsSimulatedSeed, double RankScore);
public sealed record CreatePostRequest(string? Author, string? Body, string? Symbol);
public sealed record CreateCommentRequest(string? Author, string? Body);

public sealed record LearnArticleSummaryDto(
    string Slug, string Title, string Category, string Summary,
    int ReadingMinutes, IReadOnlyList<string> Tags);
public sealed record LearnArticleDto(
    string Slug, string Title, string Category, string Summary,
    IReadOnlyList<string> Body, int ReadingMinutes, IReadOnlyList<string> Tags);
public sealed record GlossaryTermDto(string Term, string Definition, string Category);

public sealed record ProfileDto(
    string DisplayName, string Email, string RiskTolerance, string Goal,
    bool EmailNotifications, bool PriceAlertNotifications,
    bool CommunityNotifications, bool DarkMode, string Currency,
    DateTimeOffset MemberSinceUtc, bool IsSimulatedAccount);
public sealed record UpdatePreferencesRequest(
    string? DisplayName, string? RiskTolerance, string? Goal,
    bool? EmailNotifications, bool? PriceAlertNotifications,
    bool? CommunityNotifications, bool? DarkMode, string? Currency);

public sealed record NotificationDto(
    string Id, string Kind, string Title, string Body, bool IsRead,
    DateTimeOffset CreatedAtUtc, string? RelatedSymbol);

public sealed record HealthDto(
    string Status, string Mode, string Version, DateTimeOffset UtcNow, int AssetCount);

public sealed record SearchResultDto(
    string Query, string? Category, string Sort, int Count,
    IReadOnlyList<AssetDto> Results, bool IsSimulated);
