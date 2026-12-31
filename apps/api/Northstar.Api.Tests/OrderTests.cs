// Purpose: backend tests for order validation and idempotency (HTTP level).
// Run with: dotnet test apps/api/Northstar.Api.Tests
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Northstar.Api.Dtos;
using Xunit;

namespace Northstar.Api.Tests;

public class OrderTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;
    public OrderTests(WebApplicationFactory<Program> factory) => _client = factory.CreateClient();

    [Fact]
    public async Task Assets_AreSimulatedCatalog()
    {
        var assets = await _client.GetFromJsonAsync<List<AssetDto>>("/api/v1/assets");
        Assert.NotNull(assets);
        Assert.Contains(assets, a => a.Symbol == "NOVA" && a.IsSimulated);
        Assert.True(assets.Count >= 15);
    }

    [Fact]
    public async Task Buy_AboveCash_IsRejected()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("NOVA", "buy", 999_999m, Guid.NewGuid().ToString("N")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    public async Task Buy_AbovePerOrderCeiling_IsRejectedEvenWithCashLogic()
    {
        // Ceiling is $100,000 simulated; cash check alone would also fail,
        // but the error must name the limit.
        var response = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("NOVA", "buy", 100_001m, Guid.NewGuid().ToString("N")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Contains("per-order limit", await response.Content.ReadAsStringAsync());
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
        Assert.Equal("filled-simulated", first.Status);
    }

    [Fact]
    public async Task IdempotencyKeyHeader_WinsOverBody()
    {
        var headerKey = Guid.NewGuid().ToString("N");
        async Task<OrderResult?> Post()
        {
            using var message = new HttpRequestMessage(HttpMethod.Post, "/api/v1/orders")
            {
                Content = JsonContent.Create(
                    new OrderRequest("GRDN", "buy", 10m, Guid.NewGuid().ToString("N"))),
            };
            message.Headers.Add("Idempotency-Key", headerKey);
            var response = await _client.SendAsync(message);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<OrderResult>();
        }
        var first = await Post();
        var second = await Post();
        Assert.Equal(first!.OrderId, second!.OrderId);
        Assert.Equal(headerKey, first.IdempotencyKey);
    }

    [Fact]
    public async Task Health_ReportsSimulatedMode()
    {
        var health = await _client.GetFromJsonAsync<HealthDto>("/api/v1/health");
        Assert.NotNull(health);
        Assert.Equal("simulated", health!.Mode);
        Assert.True(health.AssetCount >= 15);
    }

    [Fact]
    public async Task UnknownAsset_Returns404Problem()
    {
        var response = await _client.GetAsync("/api/v1/assets/NOPE");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("problem", response.Content.Headers.ContentType?.MediaType ?? "");
    }

    [Fact]
    public async Task LegacyWatchlist_PutThenDelete_RoundTrips()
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
    public async Task Sell_PartOfHolding_FillsAndCreditsCash()
    {
        var before = await _client.GetFromJsonAsync<PortfolioDto>("/api/v1/portfolio");
        var response = await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("DIVX", "sell", 10m, Guid.NewGuid().ToString("N")));
        response.EnsureSuccessStatusCode();
        var after = await _client.GetFromJsonAsync<PortfolioDto>("/api/v1/portfolio");
        Assert.Equal(before!.Cash + 10m, after!.Cash);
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
    public async Task Portfolio_HasValuationAndAllocation()
    {
        var portfolio = await _client.GetFromJsonAsync<PortfolioDto>("/api/v1/portfolio");
        Assert.NotNull(portfolio);
        Assert.True(portfolio!.Cash >= 0);
        Assert.NotEmpty(portfolio.Holdings);
        Assert.Equal(portfolio.Cash + portfolio.HoldingsValue, portfolio.TotalValue);
        Assert.All(portfolio.Holdings, h => Assert.True(h.AllocationPct >= 0));
    }

    [Fact]
    public async Task Orders_ListContainsPlacedOrder()
    {
        var placed = await (await _client.PostAsJsonAsync("/api/v1/orders",
            new OrderRequest("BNDX", "buy", 10m, Guid.NewGuid().ToString("N"))))
            .Content.ReadFromJsonAsync<OrderResult>();
        var orders = await _client.GetFromJsonAsync<List<OrderResult>>("/api/v1/orders");
        Assert.Contains(orders!, o => o.OrderId == placed!.OrderId);
    }
}
