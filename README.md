# Northstar Invest

A simulated investing practice app in a **black liquid glass** theme:
deep black canvas, translucent glass panels with backdrop blur, hairline
borders and top-edge highlights. Social-style feed, portfolio and
allocation views, asset detail pages with charts, watchlists,
discovery/search, and a fractional buy/sell flow validated by a real
backend.

**React + TypeScript frontend. C# ASP.NET Core backend. Simulated data
only. Production-ready within that honest scope** (see
[Production readiness](#production-readiness) for exactly what that
means and what it does not).

> **Inspired-by disclaimer.** Northstar Invest is an original design study
> inspired by the clean design language of modern investing apps such as
> Public. It is not affiliated with, endorsed by, or copied from Public or
> any other brokerage. Branding, name, copy, companies, and assets are
> original and fictional. Every price, holding, and return shown is
> **simulated for practice**. There is no real trading, no real money, and
> nothing here is financial advice.

Built by [Czerny Systems](https://www.czernysystems.com) as a deliberate
skill-building project: full system thinking, data modeling, charts,
transactions, idempotency, and testing discipline.

## Demo

Animated walkthrough of the simulated demo in the black liquid glass
theme (15 seconds, loops):

![Northstar Invest demo walkthrough](docs/demo/demo.svg)

The animated walkthrough above is the in-repo demo. An MP4 version of the
same 15-second walkthrough can be added at `docs/demo/demo.mp4`.
The walkthrough is a slideshow of real screenshots of the built app,
captured headlessly from the production build, with captions.

## Screenshots

Real screenshots of the built frontend in the black liquid glass theme,
running in demo mode (the header badge says so honestly when the API is
offline). Captured headlessly from the production build, not mockups.

| Home feed | Portfolio |
| --- | --- |
| ![Home](docs/screenshots/home.svg) | ![Portfolio](docs/screenshots/portfolio.svg) |

| Discover / search | Asset detail + trade |
| --- | --- |
| ![Discover](docs/screenshots/discover.svg) | ![Asset detail](docs/screenshots/asset-detail.svg) |

| Watchlist | Profile |
| --- | --- |
| ![Watchlist](docs/screenshots/watchlist.svg) | ![Profile](docs/screenshots/profile.svg) |

> Screenshots are stored as SVG files wrapping the captured PNGs so they
> render everywhere, including in this README.

## Features

- **Home feed** with simulated portfolio value, practice feed posts, and
  top movers with sparklines.
- **Portfolio** with holdings, average cost, simulated gain/loss, and an
  allocation breakdown across cash, stocks, ETFs, bonds, and crypto.
- **Asset detail** with a price-history chart, position summary, and a
  watch/unwatch toggle.
- **Fractional buy/sell flow** by dollar amount, with estimated shares,
  client-side validation, and **backend validation** when the API is up:
  the C# service checks cash and held value before any simulated fill.
- **Idempotent orders.** Every order carries an idempotency key
  (`Idempotency-Key` header). Retrying the same submit returns the
  original fill instead of filling twice.
- **Discover/search** across the simulated catalog by symbol, name, kind.
- **Watchlist** persisted through the API when connected.
- **Profile** summary with honest practice-account labelling.
- **Honest states.** If the API is unreachable the UI says "Demo data
  (API offline)" and trades are labelled demo fills. It never pretends
  demo data came from the backend.
- **Deep links** for every view: `?view=portfolio`, `?view=discover`,
  `?view=watchlist`, `?view=profile`, `?asset=NOVA`. Navigation keeps the
  URL in sync and honours browser back/forward.
- **Black liquid glass theme** across every screen: sticky glass topbar
  and tab bar, glass cards and inputs, ambient aurora glows on pure
  black, mint accent, accessible contrast, mobile-first responsive,
  reduced-motion support.
- **Production states**: loading skeletons, empty states with a next
  action, inline form validation with `aria-invalid`/`aria-describedby`,
  a two-step review-and-confirm trade flow with quick-amount chips,
  skip-to-content link, visible focus rings, labelled controls.
- **Env-based API config**: `VITE_API_BASE` points the frontend at the
  deployed API; requests time out after 8 seconds instead of hanging.

## Architecture

```text
React + Vite + TypeScript (apps/web)
        |  fetch /api/v1/*  (Vite dev proxy -> localhost:5080)
        v
C# ASP.NET Core minimal API (apps/api/Northstar.Api)
        |
        v
SimulationStore (in-memory simulated market, backend defines truth)
```

- The backend is the source of truth for cash, holdings, watchlist, and
  order fills. The frontend renders what the API returns.
- State is in-memory and resets on API restart. That is intentional for a
  practice app; a production version would put PostgreSQL behind the same
  store interface without changing validation or idempotency rules.
- Shared TypeScript contracts live in `packages/shared` and are mirrored
  by the C# records in `Models.cs`.
- Backend production shape: problem-details errors, config-driven CORS,
  fixed-window rate limiting, health checks (`/health` and
  `/api/v1/health`), OpenAPI/Swagger (on in Development, config-gated
  elsewhere), security headers, structured logging, per-order ceiling.
- No secrets anywhere. Configuration is appsettings + environment only.

## API endpoints

All routes are versioned under `/api/v1`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/v1/health` | Health check, reports `mode: simulated` |
| GET | `/api/v1/assets` | Simulated asset catalog with price history |
| GET | `/api/v1/assets/{symbol}` | One simulated asset, 404 if unknown |
| GET | `/api/v1/portfolio` | Simulated cash and holdings |
| GET | `/api/v1/watchlist` | Watched symbols |
| PUT | `/api/v1/watchlist/{symbol}` | Watch a symbol |
| DELETE | `/api/v1/watchlist/{symbol}` | Unwatch a symbol |
| POST | `/api/v1/orders` | Place a simulated fractional order |

Order request:

```json
{ "symbol": "NOVA", "side": "buy", "amountUsd": 50, "idempotencyKey": "any-unique-string" }
```

Send the key as the `Idempotency-Key` header or in the body. Invalid
orders (unknown asset, bad side, amount over cash or over held value)
return `422` with a problem detail. Fills return
`status: "filled-simulated"`.

## Run it

Prerequisites: Node.js 20+ for the web app, .NET 8 SDK for the API.
Commands below are Git Bash friendly.

### Backend (C#)

```bash
cd apps/api/Northstar.Api
dotnet run --urls http://localhost:5080
```

### Frontend (React)

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to the C#
backend on port 5080. If you skip the backend, the app still runs in
clearly labelled demo mode with the same simulated catalog.

### Production build of the frontend

```bash
cd apps/web
npm run build
npm run preview
```

## Tests

Frontend unit tests, 12 tests (portfolio math, allocation, order
validation edges, search, formatting/parsing, sell-to-empty):

```bash
cd apps/web
npm test
```

Backend tests, 9 tests (catalog, health, unknown-asset 404 problem
details, watchlist round-trip, over-cash and over-held rejection,
invalid side/amount, idempotency fill-once, portfolio shape):

```bash
dotnet test apps/api/Northstar.Api.Tests
```

## Production readiness

This is production-ready **as a simulated-data design study**: it can be
built, containerised, deployed, health-checked, and operated. It is
**not** a brokerage and must never take real money or real orders.
Real trading would require broker-dealer licensing or a licensed
partner, KYC/AML identity verification, and market-data licenses. That
is explicitly out of scope.

### Done in this repo

- [x] Frontend production build clean (`tsc -b && vite build`), meta
      tags, Open Graph, favicon, `theme-color`, noscript message
- [x] Loading, empty, and error states; form validation; accessibility
      basics (labels, focus, aria, skip link, reduced motion)
- [x] Env-based API base URL (`VITE_API_BASE`), request timeouts
- [x] Backend: versioned `/api/v1`, validation, idempotent orders,
      problem-details errors, config-driven CORS, rate limiting,
      health endpoints, OpenAPI/Swagger, security headers, logging
- [x] Tests: 12 frontend unit tests, 9 backend xUnit tests
- [x] Dockerfiles for web (nginx static + SPA fallback) and API
      (multi-stage .NET, non-root runtime), `docker-compose.yml`
- [x] CI workflow written (`.github/workflows/ci.yml`): web test+build
      and `dotnet test` on every push and pull request. Note: the
      automation that published this repo lacks GitHub's workflow
      permission, so add that one file manually (GitHub web UI or
      `git push`) to activate CI.

### Operator steps to actually deploy

- [ ] Pick hosts (any static host or container platform for the web
      app; any container host for the API), set a domain, terminate TLS
- [ ] Set `VITE_API_BASE` at web build time to the public API origin
- [ ] Set the API's allowed CORS origin to the real frontend origin
      (`Cors__AllowedOrigins__0=https://your-frontend.example`)
- [ ] Keep Swagger off in production unless you mean to publish it
- [ ] Add monitoring/alerting on `/health`, log aggregation, backups
      once persistence exists
- [ ] Before any real users: authentication, per-user data isolation,
      PostgreSQL persistence with migrations, privacy/terms pages

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_API_BASE` | web build | Public API origin; empty locally (Vite proxies `/api`) |
| `ASPNETCORE_ENVIRONMENT` | API runtime | `Production` when deployed |
| `ASPNETCORE_URLS` | API runtime | Listen URL, e.g. `http://+:8080` in the container |
| `Cors__AllowedOrigins__0` | API runtime | Frontend origin allowed to call the API |
| `Swagger__Enabled` | API runtime | `true` only if you want public OpenAPI docs |
| `RateLimit__PermitLimit` | API runtime | Requests per minute per client (default 300) |

### Deploy with Docker Compose

```bash
docker compose up --build
# Web: http://localhost:8081
# API: http://localhost:5080/api/v1/health
```

For a public deployment, put a TLS-terminating reverse proxy in front,
rebuild the web image with your real `VITE_API_BASE`, and set the API
CORS origin to your real frontend origin.

## Folder structure

```text
public-inspired-investment-app/
├── README.md
├── LICENSE
├── package.json                  # root convenience scripts
├── docker-compose.yml            # web + API stack
├── .dockerignore
├── .gitignore
├── .github/workflows/ci.yml      # web test/build + dotnet test
├── apps/
│   ├── web/                      # React + Vite + TypeScript frontend
│   │   ├── index.html            # meta tags, Open Graph, favicon
│   │   ├── public/favicon.svg
│   │   ├── .env.example          # VITE_API_BASE documentation
│   │   ├── Dockerfile            # build + nginx static serving
│   │   ├── nginx.conf            # SPA fallback + security headers
│   │   ├── package.json
│   │   ├── package-lock.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts        # dev server + /api proxy to C# backend
│   │   └── src/
│   │       ├── main.tsx          # entry point
│   │       ├── App.tsx           # views: home, portfolio, discover,
│   │       │                     # watchlist, profile, asset detail, trade
│   │       ├── api.ts            # typed /api/v1 client + demo fallback
│   │       ├── data.ts           # deterministic simulated catalog (demo)
│   │       ├── lib.ts            # money/portfolio math, order validation
│   │       ├── lib.test.ts       # Vitest unit tests
│   │       ├── styles.css        # black liquid glass theme
│   │       └── vite-env.d.ts
│   └── api/                      # C# ASP.NET Core backend
│       ├── Dockerfile            # multi-stage, non-root runtime
│       ├── Northstar.Api/
│       │   ├── Northstar.Api.csproj
│       │   ├── Program.cs        # versioned API, CORS, rate limit,
│       │   │                     # health, Swagger, problem details
│       │   ├── Models.cs         # API contracts (records)
│       │   ├── SimulationStore.cs# simulated market, validation, idempotency
│       │   ├── appsettings.json
│       │   └── appsettings.Production.json
│       └── Northstar.Api.Tests/
│           ├── Northstar.Api.Tests.csproj
│           └── OrderTests.cs     # xUnit + WebApplicationFactory tests
├── packages/
│   └── shared/
│       └── src/
│           └── index.ts          # shared simulated-market types
└── docs/
    ├── screenshots/              # real app screenshots (SVG-wrapped PNG)
    │   ├── home.svg
    │   ├── portfolio.svg
    │   ├── discover.svg
    │   ├── asset-detail.svg
    │   ├── watchlist.svg
    │   └── profile.svg
    └── demo/
        ├── demo.svg              # animated walkthrough (plays in README)
        └── demo.mp4              # same walkthrough as video
```

## Simulated-data honesty

- Companies (Nova Semiconductor, Atlas Cloud Systems, and friends) are
  fictional. Prices are generated by a deterministic simulated walk.
- No real market data, no broker connection, no KYC, no real orders.
  Real trading would require broker-dealer licensing or a licensed
  partner, identity verification, and market-data licenses.
- No invented user counts, returns, ratings, or testimonials anywhere.

## Roadmap

- PostgreSQL persistence behind the store interface, with migrations.
- Authentication and per-user portfolios.
- Mobile app in the same monorepo sharing `packages/shared`.
- Recurring simulated investments and goal buckets.
- Deeper accessibility audit with screen-reader testing.

## License

MIT. See [LICENSE](LICENSE).

---

Northstar Invest is a Czerny Systems practice project.
https://www.czernysystems.com
