# @czerny-systems/northstar-shared

Shared TypeScript contracts for **Northstar Invest** by
[Czerny Systems](https://www.czernysystems.com): the simulated-market
types the React frontend uses and the C# ASP.NET Core API mirrors in its
DTOs (`apps/api/Northstar.Api/Dtos/Dtos.cs`).

> **Simulated data. No real money.** Every company, price, balance, and
> post described by these types is sample data, labelled simulated.
> Northstar Invest is not a brokerage and cannot trade real securities.

## Install

Published to GitHub Packages. GitHub Packages requires authentication
even for public npm packages, so add a `.npmrc` next to your
`package.json` (use a classic personal access token with
`read:packages`; never commit the token):

```ini
@czerny-systems:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
npm install @czerny-systems/northstar-shared@1.0.0
```

## Use

```ts
import {
  API_BASE_PATH,
  SIMULATION_LIMITS,
  type Asset,
  type OrderRequest,
  type Portfolio,
} from "@czerny-systems/northstar-shared";

const healthUrl = `${API_BASE_PATH}/health`; // "/api/v1/health"
```

## What is inside

- Constants: `API_BASE_PATH`, `SIMULATED_MODE`, `SIMULATION_LIMITS`,
  `ASSET_KINDS`, `ORDER_SIDES`, `HISTORY_RANGES`, `SEARCH_SORTS`,
  `RECURRING_FREQUENCIES`, `ALERT_CONDITIONS`, `RISK_TOLERANCES`.
- Types: `Asset`, `AssetHistory`, `SearchResult`, `Holding`, `Portfolio`,
  `OrderRequest`, `OrderResult`, `Watchlist`, `RecurringInvestment`,
  `PriceAlert`, `FeedPost`, `LearnArticle`, `Profile`, `AppNotification`,
  `Health`, and RFC 9457 `ProblemDetails`, plus their request shapes.
- Built output in `dist/` (ESM JavaScript + `.d.ts` declarations) with
  the TypeScript source in `src/` for reference.

## Build from source

```bash
cd packages/shared
npm install
npm run build   # tsc -p tsconfig.json -> dist/
npm pack        # local tarball, nothing published
```

## License

MIT. Repository:
https://github.com/Czerny-Systems/public-inspired-investment-app
Releases: https://github.com/Czerny-Systems/public-inspired-investment-app/releases
Packages: https://github.com/orgs/Czerny-Systems/packages
Website: https://www.czernysystems.com
