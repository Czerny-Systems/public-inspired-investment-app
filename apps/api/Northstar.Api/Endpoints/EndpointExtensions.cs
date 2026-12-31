// Purpose: composition of every /api/v1 endpoint group in one call.
namespace Northstar.Api.Endpoints;

public static class EndpointExtensions
{
    public static RouteGroupBuilder MapNorthstarEndpoints(this RouteGroupBuilder api)
    {
        api.MapHealth();
        api.MapAssets();
        api.MapSearch();
        api.MapPortfolio();
        api.MapWatchlists();
        api.MapOrders();
        api.MapRecurring();
        api.MapAlerts();
        api.MapFeed();
        api.MapLearn();
        api.MapProfile();
        api.MapNotifications();
        return api;
    }
}
