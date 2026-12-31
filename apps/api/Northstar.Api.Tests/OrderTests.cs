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
    }
}
