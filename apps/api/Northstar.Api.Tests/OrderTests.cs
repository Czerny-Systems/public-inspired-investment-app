// Purpose: backend tests for order validation and idempotency.
// Run with: dotnet test apps/api/Northstar.Api.Tests
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Northstar.Api;
using Xunit;

namespace Northstar.Api.Tests;

public class OrderTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;
    public OrderTests(WebApplicationFactory<Program> factory) => _client = factory.CreateClient();

    [Fact]
    public async Task Assets_AreSimulatedCatalog()
    {
        var assets = await _client.GetFromJsonAsync<List<Asset>>("/api/v1/assets");
        Assert.NotNull(assets);
        Assert.Contains(assets, a => a.Symbol == "NOVA");
    }

    [Fact]
    public async Task Buy_AboveCash_IsRejected()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("NOVA", "buy", 999_999m, Guid.NewGuid().ToString("N")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    public async Task SameIdempotencyKey_FillsOnce()
    {
        var key = Guid.NewGuid().ToString("N");
        var request = new OrderRequest("ATLS", "buy", 25m, key);
        var first = await (await _client.PostAsJsonAsync("/api/v1/orders", request))
            .Content.ReadFromJsonAsync<OrderResult>();
        var second = await (await _client.PostAsJsonAsync("/api/v1/orders", request))
            .Content.ReadFromJsonAsync<OrderResult>();
        Assert.NotNull(first);
        Assert.Equal(first!.OrderId, second!.OrderId);
    
    [Fact]
    public async Task Health_ReportsSimulatedMode()
    {
        var body = await _client.GetStringAsync("/api/v1/health");
        Assert.Contains("simulated", body);
    }

    [Fact]
    public async Task UnknownAsset_Returns404Problem()
    {
        var response = await _client.GetAsync("/api/v1/assets/NOPE");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("problem", response.Content.Headers.ContentType?.MediaType ?? "");
    }

    [Fact]
    public async Task Watchlist_PutThenDelete_RoundTrips()
    {
        var put = await _client.PutAsync("/api/v1/watchlist/WAVE", null);
        put.EnsureSuccessStatusCode();
        var afterPut = await put.Content.ReadFromJsonAsync<List<string>>();
        Assert.Contains("WAVE", afterPut!);

        var delete = await _client.DeleteAsync("/api/v1/watchlist/WAVE");
        delete.EnsureSuccessStatusCode();
        var afterDelete = await delete.Content.ReadFromJsonAsync<List<string>>();
        Assert.DoesNotContain("WAVE", afterDelete!);
    }

    [Fact]
    public async Task Sell_AboveHeldValue_IsRejected()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("NOVA", "sell", 999_999m, Guid.NewGuid().ToString("N")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    public async Task InvalidSide_AndNonPositiveAmount_AreRejected()
    {
        var badSide = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("NOVA", "hold", 10m, Guid.NewGuid().ToString("N")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, badSide.StatusCode);

        var badAmount = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("NOVA", "buy", 0m, Guid.NewGuid().ToString("N")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, badAmount.StatusCode);
    }

    [Fact]
    public async Task Portfolio_HasSimulatedCashAndHoldings()
    {
        var portfolio = await _client.GetFromJsonAsync<Portfolio>("/api/v1/portfolio");
        Assert.NotNull(portfolio);
        Assert.True(portfolio!.Cash >= 0);
        Assert.NotEmpty(portfolio.Holdings);
    }
}
