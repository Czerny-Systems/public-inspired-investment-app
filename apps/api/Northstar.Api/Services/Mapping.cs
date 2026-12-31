// Purpose: entity -> DTO mapping in one place (no duplicate projections).
using Northstar.Api.Domain;
using Northstar.Api.Dtos;

namespace Northstar.Api.Services;

public static class Mapping
{
    public static AssetDto Asset(AssetEntity a) => new(
        a.Symbol, a.Name, DomainText.Kind(a.Kind), a.Category, a.Price,
        a.DayChangePct, a.History, a.Blurb, a.DividendYieldPct,
        a.SimulatedMarketCapUsd, a.RiskLevel, a.Week52Low, a.Week52High,
        IsSimulated: true);

    public static OrderResult Order(OrderEntity o) => new(
        o.OrderId, o.Symbol, DomainText.Side(o.Side), o.AmountUsd, o.Shares,
        o.Price, o.Status, o.IdempotencyKey, o.PlacedAtUtc, o.Source,
        IsSimulated: true);

    public static WatchlistDto Watchlist(WatchlistEntity w) =>
        new(w.Id, w.Name, w.Symbols.ToList(), w.CreatedAtUtc);

    public static RecurringDto Recurring(RecurringInvestmentEntity r) => new(
        r.Id, r.Symbol, r.AmountUsd, r.Frequency.ToString().ToLowerInvariant(),
        r.IsActive, r.StartAtUtc, r.NextRunAtUtc, r.LastRunAtUtc,
        r.ExecutionCount, IsSimulated: true);

    public static AlertDto Alert(PriceAlertEntity a, decimal currentPrice) => new(
        a.Id, a.Symbol, a.Condition.ToString().ToLowerInvariant(), a.TargetPrice,
        currentPrice, a.IsActive, a.IsTriggered, a.CreatedAtUtc, a.TriggeredAtUtc,
        IsSimulated: true);

    public static FeedPostDto Post(FeedPostEntity p, string viewer, double rankScore) => new(
        p.Id, p.Author, p.Body, p.Symbol, p.LikedBy.Count,
        p.LikedBy.Contains(viewer),
        p.Comments.OrderBy(c => c.CreatedAtUtc)
            .Select(c => new FeedCommentDto(c.Id, c.Author, c.Body, c.CreatedAtUtc)).ToList(),
        p.CreatedAtUtc, p.IsSimulatedSeed, Math.Round(rankScore, 4));

    public static NotificationDto Notification(NotificationEntity n) => new(
        n.Id, n.Kind.ToString().ToLowerInvariant(), n.Title, n.Body, n.IsRead,
        n.CreatedAtUtc, n.RelatedSymbol);

    public static ProfileDto Profile(ProfileEntity p) => new(
        p.DisplayName, p.Email, p.RiskTolerance, p.Goal, p.EmailNotifications,
        p.PriceAlertNotifications, p.CommunityNotifications, p.DarkMode,
        p.Currency, p.MemberSinceUtc, IsSimulatedAccount: true);
}
