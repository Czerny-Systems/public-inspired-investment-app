// Purpose: simulated portfolio + holdings valuation.
using Northstar.Api.Data;
using Northstar.Api.Services;

namespace Northstar.Api.Endpoints;

public static class PortfolioEndpoints
{
    public static RouteGroupBuilder MapPortfolio(this RouteGroupBuilder api)
    {
        api.MapGet("/portfolio", (SimulationStore store, PortfolioService portfolio) =>
                Results.Ok(portfolio.Build(store)))
            .WithTags("Portfolio")
            .WithSummary("Simulated cash, holdings, valuation, allocation, gain/loss.");

        api.MapGet("/holdings", (SimulationStore store, PortfolioService portfolio) =>
                Results.Ok(portfolio.Build(store).Holdings))
            .WithTags("Portfolio").WithSummary("Simulated holdings with valuation detail.");
        return api;
    }
}
