// Purpose: simulated profile + preferences.
using Northstar.Api.Data;
using Northstar.Api.Dtos;
using Northstar.Api.Services;
using Northstar.Api.Validation;

namespace Northstar.Api.Endpoints;

public static class ProfileEndpoints
{
    private static readonly string[] RiskLevels = { "conservative", "moderate", "growth", "aggressive" };

    public static RouteGroupBuilder MapProfile(this RouteGroupBuilder api)
    {
        api.MapGet("/profile", (SimulationStore store) =>
            {
                lock (store.SyncRoot) return Results.Ok(Mapping.Profile(store.Profile));
            }).WithTags("Profile").WithSummary("Simulated practice profile.");

        api.MapPut("/profile/preferences",
            (UpdatePreferencesRequest? request, SimulationStore store) =>
            {
                if (request is null) return Problems.Unprocessable("Preferences body is required.");
                if (request.DisplayName is not null &&
                    Validate.RequiredText(request.DisplayName, "DisplayName") is { } nameError)
                    return Problems.Unprocessable(nameError);
                if (request.RiskTolerance is not null &&
                    Validate.OneOf(request.RiskTolerance, "RiskTolerance", RiskLevels) is { } riskError)
                    return Problems.Unprocessable(riskError);
                if (request.Currency is not null &&
                    Validate.OneOf(request.Currency, "Currency", "USD") is { } currencyError)
                    return Problems.Unprocessable(
                        currencyError + " Simulated accounts are USD-only.");
                lock (store.SyncRoot)
                {
                    var profile = store.Profile;
                    if (request.DisplayName is not null) profile.DisplayName = request.DisplayName.Trim();
                    if (request.RiskTolerance is not null)
                        profile.RiskTolerance = request.RiskTolerance.ToLowerInvariant();
                    if (request.Goal is not null) profile.Goal = request.Goal.Trim();
                    if (request.EmailNotifications is { } email) profile.EmailNotifications = email;
                    if (request.PriceAlertNotifications is { } alerts) profile.PriceAlertNotifications = alerts;
                    if (request.CommunityNotifications is { } community) profile.CommunityNotifications = community;
                    if (request.DarkMode is { } dark) profile.DarkMode = dark;
                    if (request.Currency is not null) profile.Currency = request.Currency.ToUpperInvariant();
                    return Results.Ok(Mapping.Profile(profile));
                }
            }).WithTags("Profile").WithSummary("Update simulated profile preferences.");
        return api;
    }
}
