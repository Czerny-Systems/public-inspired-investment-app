# Purpose: production container for the Northstar Invest C# API.
# Multi-stage: build with the .NET SDK, run on the slim ASP.NET runtime
# as a non-root user. No secrets are baked in; configure via environment.
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY Northstar.Api/Northstar.Api.csproj Northstar.Api/
RUN dotnet restore Northstar.Api/Northstar.Api.csproj
COPY Northstar.Api/ Northstar.Api/
RUN dotnet publish Northstar.Api/Northstar.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Northstar.Api.dll"]
