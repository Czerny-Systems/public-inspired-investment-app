// Purpose: HTTP tests for search/history/watchlists/recurring/alerts/
// feed/learn/profile/notifications endpoint groups.
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Northstar.Api.Dtos;
using Xunit;

namespace Northstar.Api.Tests;

public class EndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;
    public EndpointTests(WebApplicationFactory<Program> factory) => _client = factory.CreateClient();

    [Fact]
    public async Task Search_FiltersByCategoryAndRejectsBadSort()
    {
        var result = await _client.GetFromJsonAsync<SearchResultDto>(
            "/api/v1/search?category=etf&sort=price-desc");
        Assert.NotNull(result);
        Assert.True(result!.Count >= 3);
        Assert.All(result.Results, a => Assert.Equal("etf", a.Kind));
        var bad = await _client.GetAsync("/api/v1/search?sort=random");
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);
    }

    [Fact]
    public async Task AssetHistory_RangesAndValidation()
    {
        var history = await _client.GetFromJsonAsync<AssetHistoryDto>(
            "/api/v1/assets/NOVA/history?range=1W");
        Assert.Equal(7, history!.Points.Count);
        Assert.True(history.IsSimulated);
        var bad = await _client.GetAsync("/api/v1/assets/NOVA/history?range=5Y");
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);
        var missing = await _client.GetAsync("/api/v1/assets/NOPE/history");
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Holdings_MatchPortfolioHoldings()
    {
        var holdings = await _client.GetFromJsonAsync<List<HoldingDto>>("/api/v1/holdings");
        Assert.NotEmpty(holdings!);
        Assert.All(holdings, h => Assert.True(h.MarketValue > 0));
    }

    [Fact]
    public async Task Watchlists_FullCrudAndDuplicateNameConflict()
    {
        var name = $"Ideas {Guid.NewGuid():N}"[..20];
        var created = await _client.PostAsJsonAsync("/api/v1/watchlists",
            new CreateWatchlistRequest(name, new[] { "NOVA", "nova", "ATLS" }));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var watchlist = await created.Content.ReadFromJsonAsync<WatchlistDto>();
        Assert.Equal(new[] { "NOVA", "ATLS" }, watchlist!.Symbols); // de-duplicated

        var duplicate = await _client.PostAsJsonAsync("/api/v1/watchlists",
            new CreateWatchlistRequest(name, null));
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);

        var added = await (await _client.PostAsJsonAsync(
            $"/api/v1/watchlists/{watchlist.Id}/symbols", new WatchlistSymbolRequest("SOLR")))
            .Content.ReadFromJsonAsync<WatchlistDto>();
        Assert.Contains("SOLR", added!.Symbols);

        var removed = await (await _client.DeleteAsync(
            $"/api/v1/watchlists/{watchlist.Id}/symbols/SOLR"))
            .Content.ReadFromJsonAsync<WatchlistDto>();
        Assert.DoesNotContain("SOLR", removed!.Symbols);

        var unknownSymbol = await _client.PostAsJsonAsync("/api/v1/watchlists",
            new CreateWatchlistRequest($"Bad {Guid.NewGuid():N}"[..16], new[] { "NOPE" }));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, unknownSymbol.StatusCode);

        var deleted = await _client.DeleteAsync($"/api/v1/watchlists/{watchlist.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        var gone = await _client.GetAsync($"/api/v1/watchlists/{watchlist.Id}");
        Assert.Equal(HttpStatusCode.NotFound, gone.StatusCode);
    }

    [Fact]
    public async Task Recurring_CrudAndValidation()
    {
        var created = await _client.PostAsJsonAsync("/api/v1/recurring",
            new RecurringRequest("MKTX", 15m, "weekly", DateTimeOffset.UtcNow, true));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var plan = await created.Content.ReadFromJsonAsync<RecurringDto>();
        Assert.True(plan!.NextRunAtUtc > DateTimeOffset.UtcNow.AddDays(6));

        var updated = await (await _client.PutAsJsonAsync($"/api/v1/recurring/{plan.Id}",
            new RecurringRequest("DIVX", 20m, "monthly", DateTimeOffset.UtcNow, false)))
            .Content.ReadFromJsonAsync<RecurringDto>();
        Assert.Equal("DIVX", updated!.Symbol);
        Assert.False(updated.IsActive);

        var bad = await _client.PostAsJsonAsync("/api/v1/recurring",
            new RecurringRequest("MKTX", 15m, "hourly", null, null));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);

        var evaluate = await _client.PostAsync("/api/v1/recurring/evaluate", null);
        evaluate.EnsureSuccessStatusCode();

        var deleted = await _client.DeleteAsync($"/api/v1/recurring/{plan.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    }

    [Fact]
    public async Task Alerts_CrudEvaluateTriggers()
    {
        var created = await _client.PostAsJsonAsync("/api/v1/alerts",
            new AlertRequest("NOVA", "above", 1m, true)); // simulated price is far above $1
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var alert = await created.Content.ReadFromJsonAsync<AlertDto>();

        var evaluation = await (await _client.PostAsync("/api/v1/alerts/evaluate", null))
            .Content.ReadFromJsonAsync<AlertEvaluationDto>();
        Assert.True(evaluation!.NewlyTriggered >= 1);
        Assert.Contains(evaluation.Triggered, a => a.Id == alert!.Id);

        var bad = await _client.PostAsJsonAsync("/api/v1/alerts",
            new AlertRequest("NOVA", "sideways", 10m, null));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);

        var deleted = await _client.DeleteAsync($"/api/v1/alerts/{alert.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    }

    [Fact]
    public async Task Feed_PostLikeToggleAndComment()
    {
        var seed = await _client.GetFromJsonAsync<List<FeedPostDto>>("/api/v1/feed");
        Assert.NotEmpty(seed!);
        Assert.Contains(seed, p => p.IsSimulatedSeed);

        var created = await _client.PostAsJsonAsync("/api/v1/feed/posts",
            new CreatePostRequest("Practice Investor", "Practicing with simulated money.", "MKTX"));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var post = await created.Content.ReadFromJsonAsync<FeedPostDto>();

        var liked = await (await _client.PostAsync($"/api/v1/feed/posts/{post!.Id}/like", null))
            .Content.ReadFromJsonAsync<FeedPostDto>();
        Assert.Equal(1, liked!.LikeCount);
        Assert.True(liked.LikedByMe);
        var unliked = await (await _client.PostAsync($"/api/v1/feed/posts/{post.Id}/like", null))
            .Content.ReadFromJsonAsync<FeedPostDto>();
        Assert.Equal(0, unliked!.LikeCount);

        var commented = await (await _client.PostAsJsonAsync(
            $"/api/v1/feed/posts/{post.Id}/comments",
            new CreateCommentRequest("Practice Investor", "First simulated comment.")))
            .Content.ReadFromJsonAsync<FeedPostDto>();
        Assert.Single(commented!.Comments);

        var empty = await _client.PostAsJsonAsync("/api/v1/feed/posts",
            new CreatePostRequest(null, "  ", null));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, empty.StatusCode);
        var missing = await _client.PostAsync("/api/v1/feed/posts/nope/like", null);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Learn_ArticlesGlossaryAnd404()
    {
        var articles = await _client.GetFromJsonAsync<List<LearnArticleSummaryDto>>(
            "/api/v1/learn/articles");
        Assert.True(articles!.Count >= 8);
        var article = await _client.GetFromJsonAsync<LearnArticleDto>(
            $"/api/v1/learn/articles/{articles[0].Slug}");
        Assert.NotEmpty(article!.Body);
        var glossary = await _client.GetFromJsonAsync<List<GlossaryTermDto>>(
            "/api/v1/learn/glossary?q=dividend");
        Assert.Contains(glossary!, t => t.Term.Contains("Dividend"));
        var missing = await _client.GetAsync("/api/v1/learn/articles/nope");
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Profile_GetAndUpdatePreferencesWithValidation()
    {
        var profile = await _client.GetFromJsonAsync<ProfileDto>("/api/v1/profile");
        Assert.True(profile!.IsSimulatedAccount);

        var updated = await (await _client.PutAsJsonAsync("/api/v1/profile/preferences",
            new UpdatePreferencesRequest("Jerathel (practice)", "growth", null,
                null, null, true, true, "USD")))
            .Content.ReadFromJsonAsync<ProfileDto>();
        Assert.Equal("growth", updated!.RiskTolerance);
        Assert.True(updated.DarkMode);

        var bad = await _client.PutAsJsonAsync("/api/v1/profile/preferences",
            new UpdatePreferencesRequest(null, "yolo", null, null, null, null, null, null));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);
    }

    [Fact]
    public async Task Notifications_ListAndMarkRead()
    {
        var notifications = await _client.GetFromJsonAsync<List<NotificationDto>>(
            "/api/v1/notifications");
        Assert.NotEmpty(notifications!);
        var unread = notifications!.First(n => !n.IsRead);
        var read = await (await _client.PostAsync(
            $"/api/v1/notifications/{unread.Id}/read", null))
            .Content.ReadFromJsonAsync<NotificationDto>();
        Assert.True(read!.IsRead);
        var all = await (await _client.PostAsync("/api/v1/notifications/read-all", null))
            .Content.ReadFromJsonAsync<List<NotificationDto>>();
        Assert.All(all!, n => Assert.True(n.IsRead));
    }
}
