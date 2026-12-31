# Architecture

Northstar Invest is a simulated investing practice app: a React single-page
frontend, a C# ASP.NET Core API, and a small shared contract package, in one
monorepo. The backend defines truth for cash, holdings, watchlists, orders,
recurring plans, alerts, feed, profile, and notifications. The frontend renders what the API returns, and when the API is
unreachable it says so and labels its local data as demo data.

Nothing in this system touches real money, a real broker, real market data,
or a real identity. That is a deliberate scope boundary, recorded in
[ADR 0004](adr/0004-simulated-data.md) and enforced in copy, naming, and API
responses (`mode: "simulated"`, `status: "filled-simulated"`).

## System overview

```mermaid
flowchart LR
    user([Practice investor<br/>browser])
    subgraph web["apps/web — React + Vite + TypeScript"]
        spa["Single-page app<br/>home · portfolio · discover · watchlist<br/>community · learn · profile · asset detail"]
        client["services/api.ts<br/>typed /api/v1 client<br/>timeout, demo fallback"]
        demo["data/seed.ts<br/>deterministic simulated<br/>catalog (demo mode)"]
        lib["state/logic.ts + utils/<br/>money and portfolio math<br/>client-side validation"]
        spa --> client
        spa --> lib
        client -. "API unreachable:<br/>labelled demo mode" .-> demo
    end
    subgraph api["apps/api — C# ASP.NET Core minimal API"]
        routes["Program.cs + Endpoints/<br/>/api/v1 routes, CORS,<br/>rate limiting, problem details,<br/>security headers, health, Swagger"]
        store["Data/SimulationStore + Services/<br/>in-memory simulated market<br/>validation + idempotency"]
        routes --> store
    end
    shared["packages/shared<br/>TypeScript contracts"]
    user --> spa
    client -->|"fetch /api/v1/*<br/>JSON, Idempotency-Key header"| routes
    shared -. "mirrored by<br/>Dtos.cs records" .-> routes
    shared -. "imported by" .-> spa
```

### Components

| Component | Technology | Responsibility |
| --- | --- | --- |
| `apps/web` | React 18, Vite 5, TypeScript 5 | All screens (home, portfolio, discover, watchlist, community, learn, recurring, alerts, orders, profile), charts, trade flow, client-side validation, demo fallback |
| `apps/api/Northstar.Api` | ASP.NET Core (.NET 8), minimal APIs | Versioned API (assets, search, portfolio, watchlists, orders, recurring, alerts, feed, learn, profile, notifications), validation, idempotency, CORS, rate limiting, health, OpenAPI |
| `apps/api/Northstar.Api.Tests` | xUnit, `WebApplicationFactory` | Backend integration tests against the real HTTP surface |
| `packages/shared` | TypeScript interfaces | The contract both sides agree on: assets, portfolio, orders, watchlists, recurring, alerts, feed, learn, profile, notifications |

There is no database, cache, queue, or third-party service in the current
system. State lives in one in-memory `SimulationStore` singleton (seeded from
`Data/SeedData.cs`) and resets when the API restarts. For a single practice account that is a feature: every
restart returns to the same seeded starting point, which keeps demos,
screenshots, and tests deterministic.

## Monorepo layout

```text
public-inspired-investment-app/
├── README.md
├── LICENSE
├── package.json                  root convenience scripts
├── docker-compose.yml            web + API stack
├── .github/workflows/ci.yml      web test+build, dotnet test
├── apps/
│   ├── web/                      React + Vite + TypeScript
│   │   ├── index.html            meta, Open Graph, theme-color, noscript
│   │   ├── Dockerfile            Vite build, then nginx static serving
│   │   ├── nginx.conf            SPA fallback, cache policy, security headers
│   │   ├── vite.config.ts        dev server, /api proxy to the backend
│   │   └── src/
│   │       ├── main.tsx, App.tsx entry and view composition
│   │       ├── components/       layout, glass UI, SVG charts
│   │       ├── features/         home, portfolio, discover, watchlist,
│   │       │                     community, learn, recurring, alerts,
│   │       │                     orders, profile, asset/trade, legal, help
│   │       ├── services/api.ts   typed /api/v1 client, demo fallback
│   │       ├── state/            app context and pure logic (+ tests)
│   │       ├── data/             deterministic demo seed and learn content
│   │       ├── styles/           tokens, glass, base, layout, components
│   │       └── utils/            formatting, math, catalog helpers (+ tests)
│   └── api/                      C# ASP.NET Core backend
│       ├── Dockerfile            multi-stage .NET build, non-root runtime
│       ├── Northstar.Api/
│       │   ├── Program.cs        host, middleware, route-group composition
│       │   ├── Endpoints/        one module per API area
│       │   ├── Services/         orders, portfolio, pricing, search,
│       │   │                     recurring, alerts, feed ranking, mapping
│       │   ├── Domain/           entities and enums
│       │   ├── Dtos/             request/response contracts
│       │   ├── Data/             SimulationStore and deterministic SeedData
│       │   ├── Validation/       shared validation and problem helpers
│       │   ├── Configuration/    strongly-typed options
│       │   └── appsettings*.json CORS, Swagger, rate limit, simulation
│       └── Northstar.Api.Tests/  xUnit: orders, endpoints, services
├── packages/shared/src/index.ts  shared simulated-market types
└── docs/                         this documentation
    ├── adr/                      architecture decision records
    ├── screenshots/              captured app screenshots
    └── demo/                     animated walkthrough
```

The reasoning for one repository is in [ADR 0001](adr/0001-monorepo.md). The
short version: the frontend, backend, and contract change together, and a
single repository makes a contract change one reviewable diff instead of a
coordination exercise.

## Request and data flow

### Loading the app

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as React app (api.ts)
    participant A as C# API (/api/v1)
    participant S as SimulationStore

    B->>W: Open app (optionally ?view=portfolio or ?asset=NOVA)
    W->>W: Render loading skeleton (aria-busy)
    par Parallel initial load
        W->>A: GET /api/v1/assets
        W->>A: GET /api/v1/portfolio
        W->>A: GET /api/v1/watchlist
    end
    A->>S: Read catalog, cash + holdings, watchlist
    S-->>A: Seeded simulated state
    A-->>W: JSON responses
    alt All three succeed
        W->>W: source = "api", badge "Connected to C# API"
    else Any request fails or times out (8s)
        W->>W: source = "demo", badge "Demo data (API offline)"
        W->>W: Use local deterministic catalog, labelled as demo
    end
    W-->>B: Render home feed, portfolio value, movers
```

Three properties of this flow matter:

1. **The fallback is all-or-nothing.** `loadState()` in `api.ts` uses
   `Promise.all`. If any of assets, portfolio, or watchlist fails, the whole
   app enters demo mode rather than mixing backend holdings with demo prices.
   Mixed provenance would produce numbers nobody could explain.
2. **Provenance is visible.** The header badge always states whether the
   numbers came from the API or from local demo data.
3. **Requests cannot hang.** Every fetch goes through an `AbortController`
   with an 8 second timeout, so a dead API produces demo mode, not a spinner
   forever.

### Placing a simulated order

```mermaid
sequenceDiagram
    participant U as User
    participant W as React app
    participant A as C# API
    participant S as SimulationStore

    U->>W: Enter dollar amount, choose buy or sell
    W->>W: validateOrder() — fast client-side check
    W-->>U: Review step: amount, estimated shares, "No real money moves"
    U->>W: Confirm simulated buy/sell
    W->>W: Generate idempotency key (crypto.randomUUID)
    alt Connected to API
        W->>A: POST /api/v1/orders + Idempotency-Key header
        A->>S: PlaceOrder(request, key)
        S->>S: Key seen before? Return original fill
        S->>S: Validate symbol, side, amount, cash / held value, ceiling
        S->>S: Apply fill under lock, record result by key
        S-->>A: OrderResult (filled-simulated) or error
        alt Valid
            A-->>W: 200 with order id, shares, price
            W-->>U: "Simulated buy filled by API … (order sim-…)"
        else Invalid
            A-->>W: 422 problem details with reason
            W-->>U: Inline error, no state change
        end
    else Demo mode
        W->>W: applyOrder() locally
        W-->>U: "Simulated buy filled in demo mode …"
    end
```

The client-side validation exists for fast feedback only. It is never the
authority. The backend re-validates everything: symbol exists, side is
`buy` or `sell`, amount is positive and within the per-order ceiling
(`MaxOrderUsd`, currently $100,000 of simulated money), a buy does not exceed
simulated cash, and a sell does not exceed the value held. A hand-crafted
request that skips the UI gets exactly the same rules. See
[ADR 0006](adr/0006-idempotent-orders.md) for the idempotency design and the
[API reference](api-reference.md#post-apiv1orders) for the contract.

One honest limitation of the current frontend: after a successful API fill it
applies the order to its local portfolio copy with `applyOrder()` instead of
re-fetching `GET /api/v1/portfolio`. The math is the same math the backend
performs and it is unit-tested, but the backend response, not the local copy,
is the truth. Re-fetching after a fill is the cleaner pattern and is listed
in the [roadmap](roadmap.md).

### Watchlist changes

Toggling watch on an asset detail page updates local state immediately, then,
if connected, calls `PUT` or `DELETE /api/v1/watchlist/{symbol}`. In demo
mode the change stays local. The API returns the full sorted watchlist on
every mutation, so a client that wants server truth can adopt the response
wholesale instead of merging.

### Navigation and deep links

There is no router library. Views (home, portfolio, discover, watchlist,
community, learn, recurring, alerts, orders, profile) and the selected
asset are component state, mirrored
into the query string (`?view=portfolio`, `?asset=NOVA`) with
`history.replaceState`, and restored on `popstate` so browser back and
forward work. Every view is therefore shareable as a URL, and the nginx SPA
fallback only has to serve `index.html`. If the app grows nested routes
(for example `/assets/NOVA/trade`), adopting a router becomes worthwhile;
five flat views do not justify one yet.

## The simulated market

Both sides seed the same fictional catalog of seventeen assets across four
kinds (`stock`, `etf`, `bond`, `crypto`), from NOVA and ATLS through the
Northstar index, dividend, growth, and bond funds to fictional COIN and
ORB2. Prices come from a deterministic seeded simulation: 90 history points
per asset generated from a stable per-symbol seed, so every run, screenshot,
and test sees identical numbers. The starting portfolio is $1,250.00 of
simulated cash plus four seeded holdings (MKTX, NOVA, BNDX, DIVX). Seeded
state also includes two watchlists, one weekly recurring plan, one price
alert, labelled simulated feed posts, learn articles and glossary,
notifications, and the practice profile.

Determinism is the point. A practice app whose prices changed on every load
could not be screenshotted, tested, or discussed precisely. The trade-off is
that prices never move during a session. A ticking simulated feed is a
roadmap item, and it must stay visibly simulated when it arrives.

The catalog is defined twice, once in `Data/SeedData.cs` (C#) and once in
the web demo seed (TypeScript). That duplication is intentional and bounded:
demo mode must work with no backend at all. The risk is drift between the
two copies, which is why any catalog change must touch both sides in the
same pull request. See [Contributing](contributing.md).

## Backend pipeline

`Program.cs` builds a conventional ASP.NET Core pipeline. Order matters:

1. `UseExceptionHandler` and `UseStatusCodePages` turn unhandled errors and
   bare 404/405 responses into RFC 9457 problem details.
2. A small middleware adds baseline security headers
   (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
   `Referrer-Policy: no-referrer`) to every response.
3. `UseCors` applies the configuration-driven origin allowlist.
4. `UseRateLimiter` enforces the fixed-window `api` policy on the
   `/api/v1` route group.
5. Swagger/OpenAPI is served only in Development, or when
   `Swagger:Enabled=true` is set explicitly.
6. Routes are mapped as a versioned group, `/api/v1`, with tags and
   summaries that feed the OpenAPI document. `/health` is also mapped
   outside the group for infrastructure probes.

`SimulationStore` is registered as a singleton. Endpoint modules in
`Endpoints/` compose onto the `/api/v1` group; domain rules live in
`Services/` (orders, portfolio valuation, pricing, search, recurring
execution, alert evaluation, feed ranking). Mutations are serialized under
the store lock across read-check-write sequences, so concurrent retries of
the same order fill exactly once.
Money math uses `decimal` end to end on the server; shares are rounded to
six decimal places in the fill result.

## Frontend structure

`App.tsx` holds the views and the trade flow; everything testable without a
DOM lives outside it:

- Pure logic lives in `state/logic.ts` and `utils/` (formatting, math,
  catalog helpers): no React, no fetch, no globals. This is what most of
  the Vitest suite tests, alongside chart math, UI primitives, and the
  API client.
- `services/api.ts` is the only module that talks to the network. It owns
  the base URL (`VITE_API_BASE`), the timeout, problem-details error
  extraction, and the demo fallback decision.
- `data/` is the demo seed catalog and learn content for offline mode.
- `styles/` is the design system split by layer: `tokens.css`,
  `glass.css`, `base.css`, `layout.css`, `components.css`. See
  [Design system](design-system.md).

Charts are hand-drawn inline SVG components (sparkline, line, candlestick,
bar, donut)
computed from the `history` array. There is no charting library, which keeps
the bundle small and the rendering fully under the app's control. See
[Performance](performance.md).

## Key decisions

| Decision | Where recorded | One-line reason |
| --- | --- | --- |
| Monorepo for web, API, shared contracts | [ADR 0001](adr/0001-monorepo.md) | Contract changes stay one diff |
| React + Vite + TypeScript | [ADR 0002](adr/0002-react-frontend.md) | Fast dev loop, typed contract, small bundle |
| C# ASP.NET Core minimal API | [ADR 0003](adr/0003-csharp-backend.md) | Strong typing, `decimal` money math, production middleware built in |
| Simulated data only, honestly labelled | [ADR 0004](adr/0004-simulated-data.md) | Real trading needs licensing this project does not have |
| Black liquid glass design | [ADR 0005](adr/0005-liquid-glass-design.md) | A distinct, original identity with accessible contrast |
| Idempotent orders | [ADR 0006](adr/0006-idempotent-orders.md) | Retries must never double-fill, even in simulation |
| Backend defines truth | This document | Client validation is feedback, never authority |
| In-memory store, resets on restart | This document | Deterministic practice state; persistence is a roadmap phase |
| No router, no chart library, no CSS framework | This document | Five views and two charts do not justify the weight |

## What this architecture deliberately does not have

- **Authentication and per-user data.** There is one shared practice
  portfolio. Anyone who can reach the API can trade in it. That is acceptable
  for a local or demo deployment and unacceptable for a public multi-user
  product. The [security](security.md) and [roadmap](roadmap.md) documents
  state what must exist before real users.
- **Persistence.** Restarting the API resets cash, holdings, watchlist, and
  the idempotency map. PostgreSQL behind the same store shape is the planned
  step; validation and idempotency rules would not change.
- **Real-time prices.** The catalog is static per process. There is no
  websocket, polling loop, or market-data feed, simulated or otherwise.
- **Real social graph.** The feed contains labelled simulated seed members
  plus posts from the single practice account. There are no real users,
  followers, or moderation system; see [Security](security.md).

## Scaling notes, honestly

The current design is a single-process simulation. It scales exactly as far
as one API instance with in-memory state, which is the correct size for its
purpose. The seams for growth are already in the right places: a versioned
API, a store class that can be replaced by a database-backed implementation,
configuration-driven CORS and rate limits, health endpoints, and containers
for both sides. What would break first under real multi-user load is also
clear: shared state with no identity, no persistence, and a rate limiter
that is per-process. Those are roadmap phases, not surprises.
