// Purpose: pure service-logic tests (no HTTP): pricing determinism,
// valuation math, alerts, recurring schedule/execution, search, feed.
using Microsoft.Extensions.Options;
using Northstar.Api.Configuration;
using Northstar.Api.Data;
using Northstar.Api.Domain;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Xunit;

namespace Northstar.Api.Tests;

public class ServiceTests
{
    private static SimulationStore NewStore() => new(
        new PricingService(), Options.Create(new SimulationOptions()));

    [Fact]
    public void Pricing_IsDeterministicForSameSymbol()
    {
        var pricing = new PricingService();
        var a = pricing.GenerateHistory("NOVA", 100m, 0.001m, 0.01m);
        var b = pricing.GenerateHistory("NOVA", 100m, 0.001m, 0.01m);
        Assert.Equal(a, b);
        Assert.Equal(PricingService.DefaultHistoryPoints, a.Count);
        Assert.All(a, price => Assert.True(price > 0));
    }

    [Fact]
    public void Pricing_DifferentSymbolsDiffer_AndWindowsSlice()
    {
        var pricing = new PricingService();
        var nova = pricing.GenerateHistory("NOVA", 100m, 0m, 0.01m);
        var atls = pricing.GenerateHistory("ATLS", 100m, 0m, 0.01m);
        Assert.NotEqual(nova, atls);
        Assert.Equal(7, PricingService.Window(nova, "1W").Count);
        Assert.Equal(30, PricingService.Window(nova, "1M").Count);
        Assert.Equal(nova.Count, PricingService.Window(nova, "ALL").Count);
        Assert.Equal(nova[^1], PricingService.Window(nova, "1W")[^1]);
    }

    [Fact]
    public void ChangePct_Math()
    {
        Assert.Equal(10m, PricingService.ChangePct(100m, 110m));
        Assert.Equal(-50m, PricingService.ChangePct(200m, 100m));
        Assert.Equal(0m, PricingService.ChangePct(0m, 100m));
    }

    [Fact]
    public void Valuation_Math()
    {
        var holding = new HoldingEntity("NOVA", 10m, 100m);
        Assert.Equal(1200m, PortfolioService.MarketValue(holding, 120m));
        Assert.Equal(1000m, PortfolioService.CostBasis(holding));
        Assert.Equal(200m, PortfolioService.GainLoss(holding, 120m));
        Assert.Equal(20m, PortfolioService.GainLossPct(holding, 120m));
        Assert.Equal(25m, PortfolioService.AllocationPct(250m, 1000m));
        Assert.Equal(0m, PortfolioService.AllocationPct(250m, 0m));
    }

    [Fact]
    public void OrderService_BuyUpdatesAverageCost()
    {
        var store = NewStore();
        var orders = new OrderService(Options.Create(new SimulationOptions()));
        var asset = store.FindAsset("NOVA")!;
        var heldBefore = store.Holdings.Single(h => h.Symbol == "NOVA");
        var (result, error) = orders.Place(store,
            new OrderRequest("NOVA", "buy", 100m, "key-avg"), "key-avg");
        Assert.Null(error);
        Assert.NotNull(result);
        var heldAfter = store.Holdings.Single(h => h.Symbol == "NOVA");
        Assert.True(heldAfter.Shares > heldBefore.Shares);
        // Average cost moves toward the fill price, never past it.
        Assert.InRange(heldAfter.AverageCost,
            Math.Min(heldBefore.AverageCost, asset.Price),
            Math.Max(heldBefore.AverageCost, asset.Price));
    }

    [Fact]
    public void OrderService_RejectsUnknownBelowMinimumAndMissingKey()
    {
        var store = NewStore();
        var orders = new OrderService(Options.Create(new SimulationOptions()));
        Assert.NotNull(orders.Place(store,
            new OrderRequest("NOPE", "buy", 10m, "k1"), "k1").Error);
        Assert.NotNull(orders.Place(store,
            new OrderRequest("NOVA", "buy", 0.50m, "k2"), "k2").Error);
        Assert.NotNull(orders.Place(store,
            new OrderRequest("NOVA", "buy", 10m, ""), "").Error);
    }

    [Fact]
    public void Alerts_TriggerOnceAndNotify()
    {
        var store = NewStore();
        var price = store.FindAsset("NOVA")!.Price;
        store.Alerts.Add(new PriceAlertEntity
        {
            Id = "test-alert", Symbol = "NOVA", Condition = AlertCondition.Above,
            TargetPrice = price - 1m, IsActive = true, CreatedAtUtc = DateTimeOffset.UtcNow,
        });
        var service = new AlertService();
        var first = service.Evaluate(store, DateTimeOffset.UtcNow);
        Assert.Equal(1, first.NewlyTriggered);
        var second = service.Evaluate(store, DateTimeOffset.UtcNow);
        Assert.Equal(0, second.NewlyTriggered);
        Assert.Contains(store.Notifications, n => n.RelatedSymbol == "NOVA");
        Assert.True(AlertService.IsTriggered(AlertCondition.Below, 100m, 100m));
        Assert.False(AlertService.IsTriggered(AlertCondition.Above, 100m, 99m));
    }

    [Fact]
    public void Recurring_NextRunMath()
    {
        var start = new DateTimeOffset(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);
        Assert.Equal(start.AddDays(1), RecurringService.NextRun(start, RecurringFrequency.Daily));
        Assert.Equal(start.AddDays(7), RecurringService.NextRun(start, RecurringFrequency.Weekly));
        Assert.Equal(start.AddDays(14), RecurringService.NextRun(start, RecurringFrequency.Biweekly));
        Assert.Equal(start.AddMonths(1), RecurringService.NextRun(start, RecurringFrequency.Monthly));
        // Long pause: next run lands strictly after now, no burst catch-up.
        var next = RecurringService.NextRunAfter(
            start, RecurringFrequency.Weekly, start.AddDays(30));
        Assert.True(next > start.AddDays(30));
        Assert.True(next <= start.AddDays(37));
    }

    [Fact]
    public void Recurring_ExecuteDueBuysAndAdvances()
    {
        var store = NewStore();
        var now = DateTimeOffset.UtcNow;
        store.Recurring.Add(new RecurringInvestmentEntity
        {
            Id = "due-plan", Symbol = "MKTX", AmountUsd = 10m,
            Frequency = RecurringFrequency.Weekly, IsActive = true,
            StartAtUtc = now.AddDays(-7), NextRunAtUtc = now.AddMinutes(-1),
        });
        var service = new RecurringService(
            new OrderService(Options.Create(new SimulationOptions())));
        var cashBefore = store.Cash;
        var results = service.ExecuteDue(store, now);
        var mine = Assert.Single(results, r => r.PlanId == "due-plan");
        Assert.True(mine.Executed);
        Assert.Equal(cashBefore - 10m, store.Cash);
        var plan = store.Recurring.Single(r => r.Id == "due-plan");
        Assert.Equal(1, plan.ExecutionCount);
        Assert.True(plan.NextRunAtUtc > now);
        // Second tick at the same instant does not re-execute.
        Assert.DoesNotContain(service.ExecuteDue(store, now), r => r.PlanId == "due-plan");
    }

    [Fact]
    public void Recurring_InsufficientCashReportsErrorAndAdvances()
    {
        var store = NewStore();
        var now = DateTimeOffset.UtcNow;
        store.Recurring.Add(new RecurringInvestmentEntity
        {
            Id = "broke-plan", Symbol = "MKTX", AmountUsd = 999_999m,
            Frequency = RecurringFrequency.Daily, IsActive = true,
            StartAtUtc = now.AddDays(-1), NextRunAtUtc = now.AddMinutes(-1),
        });
        var service = new RecurringService(
            new OrderService(Options.Create(new SimulationOptions())));
        var result = Assert.Single(service.ExecuteDue(store, now), r => r.PlanId == "broke-plan");
        Assert.False(result.Executed);
        Assert.NotNull(result.Error);
        Assert.True(store.Recurring.Single(r => r.Id == "broke-plan").NextRunAtUtc > now);
    }

    [Fact]
    public void Search_FiltersAndSorts()
    {
        var store = NewStore();
        var search = new SearchService();
        var etfs = search.Search(store.Assets, null, "etf", "symbol");
        Assert.NotEmpty(etfs);
        Assert.All(etfs, a => Assert.Equal(AssetKind.Etf, a.Kind));
        var nova = search.Search(store.Assets, "nova", null, "symbol");
        Assert.Contains(nova, a => a.Symbol == "NOVA");
        var byPrice = search.Search(store.Assets, null, null, "price-desc");
        Assert.Equal(byPrice.OrderByDescending(a => a.Price).Select(a => a.Symbol),
                     byPrice.Select(a => a.Symbol));
        Assert.Empty(search.Search(store.Assets, "zzzz-no-match", null, "symbol"));
    }

    [Fact]
    public void Feed_RankingDecaysWithAge()
    {
        var now = DateTimeOffset.UtcNow;
        FeedPostEntity Post(string id, double hoursAgo, int likes)
        {
            var post = new FeedPostEntity
            {
                Id = id, Author = "Test", Body = "Body",
                CreatedAtUtc = now.AddHours(-hoursAgo),
            };
            for (var i = 0; i < likes; i++) post.LikedBy.Add($"user-{i}");
            return post;
        }
        var fresh = Post("fresh", 1, 2);
        var stale = Post("stale", 24 * 30, 2);
        Assert.True(FeedService.Score(fresh, now) > FeedService.Score(stale, now));
        var ranked = new FeedService().Rank(new[] { stale, fresh }, now);
        Assert.Equal("fresh", ranked[0].Post.Id);
        var recent = new FeedService().Rank(new[] { stale, fresh }, now, "recent");
        Assert.Equal("fresh", recent[0].Post.Id);
    }
}
