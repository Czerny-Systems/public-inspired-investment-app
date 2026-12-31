# API reference

The Northstar Invest API is a versioned JSON API served by the C# ASP.NET
Core backend in `apps/api`. Every route lives under `/api/v1`. All data is
simulated practice data. There is no real trading, no real money, and no
authentication in the current system: the API serves one shared practice
portfolio to anyone who can reach it. Read [Security](security.md) before
exposing it beyond your own machine.

## Endpoint index

Every endpoint below is implemented in `apps/api` today. State is one
shared simulated practice account held in memory; it resets on API
restart. There is no authentication yet, so profile, feed, and
notification endpoints operate on that single practice account and seed
content is labelled simulated. See [Security](security.md) before
exposing the API beyond your own machine.

| Area | Endpoints |
| --- | --- |
| Health | `GET /api/v1/health`, `GET /health` |
| Assets | `GET /api/v1/assets`, `GET /api/v1/assets/{symbol}`, `GET /api/v1/assets/{symbol}/history?range=1W\|1M\|3M\|ALL` |
| Search | `GET /api/v1/search?q=&category=&sort=` |
| Portfolio | `GET /api/v1/portfolio`, `GET /api/v1/holdings` |
| Watchlists | `GET/POST /api/v1/watchlists`, `GET/PUT/DELETE /api/v1/watchlists/{id}`, `POST /api/v1/watchlists/{id}/symbols`, `DELETE /api/v1/watchlists/{id}/symbols/{symbol}` |
| Legacy watchlist | `GET /api/v1/watchlist`, `PUT/DELETE /api/v1/watchlist/{symbol}` |
| Orders | `GET /api/v1/orders`, `POST /api/v1/orders` (idempotent) |
| Recurring | `GET/POST /api/v1/recurring`, `PUT/DELETE /api/v1/recurring/{id}`, `POST /api/v1/recurring/evaluate` |
| Alerts | `GET/POST /api/v1/alerts`, `PUT/DELETE /api/v1/alerts/{id}`, `POST /api/v1/alerts/evaluate` |
| Feed | `GET /api/v1/feed?sort=ranked\|recent`, `POST /api/v1/feed/posts`, `POST /api/v1/feed/posts/{id}/like`, `POST /api/v1/feed/posts/{id}/comments` |
| Learn | `GET /api/v1/learn/articles?category=`, `GET /api/v1/learn/articles/{slug}`, `GET /api/v1/learn/glossary?q=` |
| Profile | `GET /api/v1/profile`, `PUT /api/v1/profile/preferences` |
| Notifications | `GET /api/v1/notifications?unreadOnly=`, `POST /api/v1/notifications/{id}/read`, `POST /api/v1/notifications/read-all` |

## Conventions

### Base URL and versioning

Local development: `http://localhost:5080`. Docker Compose publishes the API
on the same port. In production the origin is whatever host you deploy to;
the web app learns it from the `VITE_API_BASE` build-time variable.

The version is in the path. Breaking changes get a new version prefix
(`/api/v2`); additive changes (new fields, new endpoints) may land in
`/api/v1`. Clients must ignore unknown JSON fields.

### Content type and casing

Requests and responses are JSON (`application/json`). Property names are
camelCase on the wire (`amountUsd`, `dayChangePct`, `averageCost`), matching
the TypeScript contracts in `packages/shared/src/index.ts` and the C#
records in `Dtos/Dtos.cs` under ASP.NET Core's default web JSON options.

### Money, shares, and percentages

- Money amounts are JSON numbers in USD, computed server-side with C#
  `decimal`. The seeded catalog prices are exact to the cent.
- Fractional shares are supported. A fill's `shares` value is rounded to
  six decimal places.
- `dayChangePct` is a percentage number, not a fraction: `0.81` means
  +0.81 percent. It is derived from the last two simulated history points.
- Symbols are case-insensitive on input and always returned uppercase.

### Errors: problem details

Every error response uses RFC 9457 problem details
(`application/problem+json`), produced by `AddProblemDetails`,
`UseExceptionHandler`, and `UseStatusCodePages`. Shape:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.5",
  "title": "Not Found",
  "status": 404,
  "detail": "Unknown simulated asset 'NOPE'."
}
```

| Status | Meaning in this API |
| --- | --- |
| `200` | Success, including a replayed idempotent order |
| `201` | Created (watchlist, recurring plan, alert, post) |
| `204` | Deleted (watchlist, recurring plan, alert) |
| `409` | Conflict, e.g. duplicate watchlist name |
| `404` | Unknown symbol, id, slug, or route |
| `405` | Known path, wrong method (problem details via status code pages) |
| `422` | The request was understood but breaks a simulation rule (over cash, bad side, amount too large) |
| `429` | Rate limit exceeded |
| `500` | Unhandled server error; body is problem details without internals |

Clients should display `detail` to the user when present. The web client
does exactly that for rejected orders and falls back to
`Order rejected ({status}).` when no detail is available.

### Rate limiting

The `/api/v1` group requires the `api` fixed-window policy: by default
**300 requests per minute** per client, queue limit 0, rejection status
`429`. The limit is configuration (`RateLimit:PermitLimit`, environment
`RateLimit__PermitLimit`), not a hardcoded constant. It is abuse
protection for a public demo, not a paywall or a fairness system, and it is
per-process: multiple API replicas would each enforce their own window.
`GET /health` outside the group is not rate limited, so infrastructure
probes keep working during an incident.

### CORS

CORS origins come from configuration (`Cors:AllowedOrigins`), never from
code. The default in `appsettings.json` allows the Vite dev server
(`http://localhost:5173`). Production sets the real frontend origin, for
example:

```bash
Cors__AllowedOrigins__0=https://your-frontend.example
```

The policy allows any header and any method from allowlisted origins, which
is what lets the browser send `Content-Type: application/json` and the
`Idempotency-Key` header. There is no credentialed CORS because there are
no cookies or sessions. Never widen this to `*` on a public deployment
without understanding that any website could then drive the practice
portfolio from a visitor's browser; see [Security](security.md).

### Security headers

Every API response carries `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`. The nginx
config serving the web app sets the same three headers.

### OpenAPI

Swagger UI and the OpenAPI document (`/swagger/v1/swagger.json`) are served
in Development, or anywhere `Swagger:Enabled=true` is configured. They are
off by default in production. The document title and description state that
the API is simulated.

### Authentication

There is none. No tokens, no cookies, no per-user isolation. Every caller
shares the one seeded practice portfolio, and state resets when the API
restarts. Endpoints that imply a user (profile, preferences,
notifications, posts) operate on the single shared practice account.
Authentication and per-user isolation are a roadmap phase; do not build
a public multi-user product on the current API shape.

---

## Implemented endpoints

### GET /api/v1/health

Health check that also reports the operating mode, so a monitor or a human
can confirm they are looking at the simulation.

```bash
curl http://localhost:5080/api/v1/health
```

```json
{
  "status": "ok",
  "mode": "simulated",
  "version": "v1",
  "utcNow": "2026-12-31T21:00:00Z",
  "assetCount": 17
}
```

`GET /health` (outside the versioned group, not rate limited) is the
ASP.NET Core health-check endpoint for load balancers and container probes.
It returns a plain-text health status rather than the JSON above.

### GET /api/v1/assets

The full simulated catalog: seventeen fictional assets sorted by symbol,
each with 90 points of simulated price history, oldest first. The last
history point is the current simulated `price`; `dayChangePct` compares
the last two points. Every asset carries `isSimulated: true`.

```bash
curl http://localhost:5080/api/v1/assets
```

One element (price values are the deterministic seeded simulation;
read the live response for exact current values):

```json
{
  "symbol": "NOVA",
  "name": "Nova Semiconductor",
  "kind": "stock",
  "category": "technology",
  "price": 148.92,
  "dayChangePct": 0.81,
  "history": [119.53, 120.85, "... 86 more points ...", 147.73, 148.92],
  "blurb": "Fictional chip designer used for practice orders.",
  "dividendYieldPct": 0.4,
  "simulatedMarketCapUsd": 48000000000,
  "riskLevel": "high",
  "week52Low": 112.40,
  "week52High": 151.20,
  "isSimulated": true
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `symbol` | string | Uppercase ticker of a fictional asset |
| `name` | string | Fictional company or fund name |
| `kind` | string | One of `stock`, `etf`, `bond`, `crypto` |
| `category` | string | Sector/theme, e.g. `technology`, `index`, `bonds` |
| `price` | number | Current simulated price in USD |
| `dayChangePct` | number | Simulated percent change, e.g. `0.81` = +0.81% |
| `history` | number[] | 90 simulated closing prices, oldest first |
| `blurb` | string | One-line description; fictional companies say so |
| `dividendYieldPct` | number | Simulated yield percent; `0` when none |
| `simulatedMarketCapUsd` | number | Fictional market cap, labelled simulated in the field name |
| `riskLevel` | string | `low`, `moderate`, `high`, or `very-high` |
| `week52Low` / `week52High` | number | Min/max of the simulated history window |
| `isSimulated` | boolean | Always `true` |

Catalog: NOVA, ATLS, GRDN, SOLR, ORBT, WAVE, BRDG, LUMN, FRST, PAYM
(stocks); MKTX, DIVX, GRWX (ETFs); BNDX, SHBX (bond funds); COIN, ORB2
(fictional crypto). Prices come from a deterministic seeded simulation,
stable across restarts, and do not tick during a session. The web app's
demo fallback carries the same catalog for offline use.

### GET /api/v1/assets/{symbol}

One asset by symbol, case-insensitive.

```bash
curl http://localhost:5080/api/v1/assets/nova
```

Returns the same object shape as one element of `GET /api/v1/assets`.
Unknown symbols return `404` problem details:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.5",
  "title": "Not Found",
  "status": 404,
  "detail": "Unknown simulated asset 'NOPE'."
}
```

### GET /api/v1/assets/{symbol}/history

A window of simulated price history. `range` is one of `1W` (7 points),
`1M` (30), `3M` (90), or `ALL` (default, all 90). Any other value is a
`422`.

```bash
curl "http://localhost:5080/api/v1/assets/NOVA/history?range=1M"
```

```json
{
  "symbol": "NOVA",
  "range": "1M",
  "isSimulated": true,
  "points": [{ "index": 0, "close": 141.20 }, { "index": 1, "close": 142.05 }],
  "changePct": 5.46,
  "high": 151.20,
  "low": 138.90
}
```

### GET /api/v1/search

Search, filter, and sort the simulated catalog server-side. `q` matches
symbol, name, category, and blurb case-insensitively; `category` matches
a category or a kind (`stock`, `etf`, `bond`, `crypto`); `sort` is one
of `symbol` (default), `name`, `price-asc`, `price-desc`,
`change-desc`, `change-asc`. An unknown sort is a `422`.

```bash
curl "http://localhost:5080/api/v1/search?q=nova&sort=price-desc"
```

```json
{
  "query": "nova",
  "category": null,
  "sort": "price-desc",
  "count": 1,
  "results": [{ "symbol": "NOVA", "name": "Nova Semiconductor", "kind": "stock" }],
  "isSimulated": true
}
```

`results` contains full asset objects, same shape as `GET /api/v1/assets`.
The web app also filters client-side for instant feedback; both use the
same matching semantics.

### GET /api/v1/portfolio

Simulated cash and holdings. This is the backend's truth for the practice
account; the frontend derives total value and allocation from it plus
catalog prices.

```bash
curl http://localhost:5080/api/v1/portfolio
```

Seeded starting state (before any orders, and after every API restart)
has $1,250.00 simulated cash and four holdings. The response includes
server-computed valuation so every client shows identical numbers:

```json
{
  "cash": 1250.00,
  "holdings": [
    {
      "symbol": "MKTX", "name": "Northstar Total Market",
      "shares": 4.25, "averageCost": 221.40, "currentPrice": 259.80,
      "marketValue": 1104.15, "costBasis": 940.95,
      "unrealizedGainLoss": 163.20, "unrealizedGainLossPct": 17.34,
      "allocationPct": 31.20
    }
  ],
  "holdingsValue": 2286.10,
  "totalValue": 3536.10,
  "totalCostBasis": 2100.35,
  "unrealizedGainLoss": 185.75,
  "unrealizedGainLossPct": 8.84,
  "isSimulated": true
}
```

Exact prices come from the seeded simulation; read the live response
for current values. Holding fields: `symbol`, `name`, `shares`
(fractional), `averageCost` (share-weighted simulated cost),
`currentPrice`, `marketValue`, `costBasis`, `unrealizedGainLoss`,
`unrealizedGainLossPct`, and `allocationPct` (share of total portfolio
value). Portfolio fields: `cash`, `holdings`, `holdingsValue`,
`totalValue` (cash plus holdings), `totalCostBasis`,
`unrealizedGainLoss`, `unrealizedGainLossPct`, `isSimulated`.

### GET /api/v1/holdings

Just the holdings array from the portfolio response, with the same
valuation fields, for clients that do not need cash and totals.

Buys update `averageCost` as a share-weighted average. A sell that empties
a position (remaining shares at or below 0.000001) removes the holding.

### GET /api/v1/watchlist

Watched symbols, sorted alphabetically.

```bash
curl http://localhost:5080/api/v1/watchlist
# ["ATLS", "COIN", "ORBT", "SOLR"]
```

### PUT /api/v1/watchlist/{symbol}

Watch a symbol. Idempotent: watching an already-watched symbol succeeds and
changes nothing. Returns the full updated watchlist so clients can adopt
server truth directly.

```bash
curl -X PUT http://localhost:5080/api/v1/watchlist/WAVE
# ["ATLS", "COIN", "ORBT", "SOLR", "WAVE"]
```

Unknown symbol: `404` problem details, same shape as the asset endpoint.

### DELETE /api/v1/watchlist/{symbol}

Unwatch a symbol. Also idempotent: unwatching a symbol that is not watched
succeeds. Returns the full updated watchlist. Unknown symbol: `404`.

```bash
curl -X DELETE http://localhost:5080/api/v1/watchlist/WAVE
# ["ATLS", "COIN", "ORBT", "SOLR"]
```

### POST /api/v1/orders

Place a simulated fractional order by dollar amount. The backend validates
and fills it against simulated cash or held value. This is the only
mutating endpoint that moves (simulated) money, and it is idempotent.

Request:

```bash
curl -X POST http://localhost:5080/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 7f3a9c2e-0000-4000-8000-000000000001" \
  -d '{ "symbol": "NOVA", "side": "buy", "amountUsd": 50 }'
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `symbol` | string | yes | Case-insensitive; must be a catalog symbol |
| `side` | string | yes | `buy` or `sell`, case-insensitive |
| `amountUsd` | number | yes | Dollar amount; fractional shares are computed from it |
| `idempotencyKey` | string | no | Fallback if the header is absent |

Idempotency key resolution, in order: the `Idempotency-Key` header wins,
then the body's `idempotencyKey`, then a server-generated GUID. A
server-generated key means that request cannot be safely retried, so real
clients should always send their own key, one per intended order, generated
before the first attempt (the web app uses `crypto.randomUUID()`).

Success, `200`:

```json
{
  "orderId": "sim-9f2c41ab77d3",
  "symbol": "NOVA",
  "side": "buy",
  "amountUsd": 50,
  "shares": 0.335743,
  "price": 148.92,
  "status": "filled-simulated",
  "idempotencyKey": "7f3a9c2e-0000-4000-8000-000000000001",
  "placedAtUtc": "2026-12-31T21:00:00Z",
  "source": "manual",
  "isSimulated": true
}
```

`orderId` is `sim-` plus 12 hex characters. `status` is always
`filled-simulated` for a fill; there are no pending, partial, or rejected
order objects, because rejection is an error response, not an order.

**Replay semantics.** Re-sending the same idempotency key returns the
original `OrderResult` with the same `orderId`, and does not fill again,
even if the replayed body differs. The key identifies the intended order;
clients must never reuse a key for a different intended order. The check
runs before validation and again inside the store lock, so concurrent
retries fill exactly once. Keys are remembered for the life of the process
and forgotten on restart, along with all other state. See
[ADR 0006](adr/0006-idempotent-orders.md).

Validation failures return `422` problem details. Rules, in the order the
backend applies them:

| Rule | `detail` example |
| --- | --- |
| Body missing symbol or side | `Order body must include symbol, side ('buy' or 'sell'), and amountUsd.` |
| Unknown symbol | `Unknown simulated asset 'NOPE'.` |
| Side not buy/sell | `Side must be 'buy' or 'sell'.` |
| Amount zero or negative | `Amount must be greater than $0.` |
| Amount over the per-order ceiling ($100,000 simulated) | `Amount exceeds the simulated per-order limit of $100,000.` |
| Buy over available simulated cash | `Amount exceeds available simulated cash.` |
| Sell over value held (with a half-cent tolerance for full exits) | `Amount exceeds the value held in this asset.` |

Note the ceiling check runs before the cash check, so an order for
$999,999 is rejected for exceeding the ceiling, not for exceeding cash.
Either way it is a `422` and no state changes. A rejected order does not
consume its idempotency key: fixing the amount and retrying with the same
key is evaluated fresh. Only successful fills are recorded by key.

### GET /api/v1/orders

Simulated order history, newest first, in the same `OrderResult` shape.
`source` distinguishes `manual` orders from `recurring` executions.
History lives in memory and resets on API restart, like all state here.

---

## Watchlists (named) and legacy watchlist

Two seeded lists exist at startup: "My watchlist" (ORBT, SOLR, COIN,
ATLS) and "Income ideas (simulated)" (DIVX, BNDX, GRDN).

```http
GET    /api/v1/watchlists
POST   /api/v1/watchlists                 { "name": "Retirement ideas", "symbols": ["BNDX", "MKTX"] }
GET    /api/v1/watchlists/{id}
PUT    /api/v1/watchlists/{id}            { "name": "Long term", "symbols": ["MKTX"] }
DELETE /api/v1/watchlists/{id}
POST   /api/v1/watchlists/{id}/symbols    { "symbol": "WAVE" }
DELETE /api/v1/watchlists/{id}/symbols/{symbol}
```

```json
{
  "id": "watchlist-main",
  "name": "My watchlist",
  "symbols": ["ORBT", "SOLR", "COIN", "ATLS"],
  "createdAtUtc": "2026-12-24T21:00:00Z"
}
```

Rules: names are required, trimmed, and unique case-insensitively
(duplicate create returns `409` problem details); symbols are validated
against the catalog (`422` for unknown) and de-duplicated; adding a
symbol is idempotent; `PUT` renames and/or replaces the symbol list
(omitted fields are left alone); unknown list id is `404`; delete
returns `204`. Create returns `201` with a `Location` header.

The legacy single-list routes documented earlier (`GET /api/v1/watchlist`,
`PUT/DELETE /api/v1/watchlist/{symbol}`) operate on the first watchlist
and return its sorted symbols. They are kept working for existing
clients; new clients should use the named routes.

## Recurring simulated investments

Scheduled practice buys for dollar-cost averaging. One plan is seeded:
$25 of MKTX weekly.

```http
GET    /api/v1/recurring
POST   /api/v1/recurring
PUT    /api/v1/recurring/{id}
DELETE /api/v1/recurring/{id}
POST   /api/v1/recurring/evaluate
```

```bash
curl -X POST http://localhost:5080/api/v1/recurring \
  -H "Content-Type: application/json" \
  -d '{ "symbol": "MKTX", "amountUsd": 25, "frequency": "weekly" }'
```

```json
{
  "id": "recurring-seed-1",
  "symbol": "MKTX",
  "amountUsd": 25,
  "frequency": "weekly",
  "isActive": true,
  "startAtUtc": "2026-12-17T21:00:00Z",
  "nextRunAtUtc": "2027-01-07T21:00:00Z",
  "lastRunAtUtc": "2026-12-31T21:00:00Z",
  "executionCount": 2,
  "isSimulated": true
}
```

`frequency` is `daily`, `weekly`, `biweekly`, or `monthly`. Amount must
be positive; symbol must exist; violations are `422`. Create returns
`201`; delete returns `204`; unknown id is `404`. `PUT` replaces the
plan fields and recomputes `nextRunAtUtc`; set `isActive: false` to
pause.

There is no background scheduler process. `POST /api/v1/recurring/evaluate`
is the scheduler tick: it executes every due active plan as an ordinary
idempotent simulated buy (source `recurring`), advances `nextRunAtUtc`,
records `lastRunAtUtc` and `executionCount`, and creates a notification.
A due plan that exceeds simulated cash is skipped for that run, never
partially filled. An operator who wants hands-free execution calls
evaluate on a schedule; the endpoint is safe to call repeatedly.

## Price alerts

```http
GET    /api/v1/alerts
POST   /api/v1/alerts
PUT    /api/v1/alerts/{id}
DELETE /api/v1/alerts/{id}
POST   /api/v1/alerts/evaluate
```

```bash
curl -X POST http://localhost:5080/api/v1/alerts \
  -H "Content-Type: application/json" \
  -d '{ "symbol": "NOVA", "condition": "below", "targetPrice": 130 }'
```

```json
{
  "id": "alert-seed-1",
  "symbol": "NOVA",
  "condition": "below",
  "targetPrice": 130.00,
  "currentPrice": 148.92,
  "isActive": true,
  "isTriggered": false,
  "createdAtUtc": "2026-12-29T21:00:00Z",
  "triggeredAtUtc": null,
  "isSimulated": true
}
```

`condition` is `above` or `below`; `targetPrice` must be positive;
unknown symbol, bad condition, or bad price is `422`. Create returns
`201`; delete returns `204`; unknown id is `404`. Editing an alert
re-arms it (`isTriggered` resets). `POST /api/v1/alerts/evaluate`
checks active alerts against current simulated prices, marks newly
triggered alerts, creates one notification per trigger, and returns
`{ evaluated, newlyTriggered, triggered, isSimulated }`. Because
simulated prices are static within a session, evaluation is
deterministic: an alert either already crosses its target or it does
not, until prices tick in a future phase.

## Feed, posts, comments, likes

A simulated community feed. Seed posts are authored by labelled
simulated members (`isSimulatedSeed: true`); posts you create belong to
the shared practice account. There is no real community and no
engagement metric here represents real people.

```http
GET  /api/v1/feed?sort=ranked
GET  /api/v1/feed?sort=recent
POST /api/v1/feed/posts
POST /api/v1/feed/posts/{id}/like
POST /api/v1/feed/posts/{id}/comments
```

```bash
curl -X POST http://localhost:5080/api/v1/feed/posts \
  -H "Content-Type: application/json" \
  -d '{ "body": "Rebalanced my simulated portfolio toward bonds today.", "symbol": "BNDX" }'
```

```json
{
  "id": "seed-post-1",
  "author": "Maya (simulated member)",
  "body": "Started a simulated weekly recurring buy into the total-market ETF...",
  "symbol": "MKTX",
  "likeCount": 3,
  "likedByMe": true,
  "comments": [
    { "id": "seed-post-1-c1", "author": "Sam (simulated member)",
      "body": "Same here. Boring on purpose is the point.",
      "createdAtUtc": "2026-12-31T17:00:00Z" }
  ],
  "createdAtUtc": "2026-12-31T16:00:00Z",
  "isSimulatedSeed": true,
  "rankScore": 1.42
}
```

Rules: `sort` is `ranked` (default, score from likes, comments, and
recency) or `recent`; anything else is `422`. Post `body` is required
plain text, maximum 2000 characters; comment `body` maximum 1000.
`author` defaults to "Practice Investor". An optional `symbol` must be
a catalog asset. Create returns `201`. Like is a toggle: posting again
unlikes, and the response is the full updated post with `likedByMe`
reflecting the practice account. Comments return the full updated post.
Unknown post id is `404`. Bodies are stored and returned as plain text;
clients must render them escaped, never as HTML. There is no
moderation system, which is one more reason this feed is a labelled
simulation for a single practice account, not a public community.

## Learn

Original educational articles and a glossary, seeded in the backend.
Content explains concepts with simulated examples and is not financial
advice.

```http
GET /api/v1/learn/articles
GET /api/v1/learn/articles?category=basics
GET /api/v1/learn/articles/{slug}
GET /api/v1/learn/glossary
GET /api/v1/learn/glossary?q=dividend
```

Article summary: `{ slug, title, category, summary, readingMinutes,
tags }`. Article detail adds `body`, an array of paragraph strings.
Unknown slug is `404`. Glossary terms are `{ term, definition,
category }`, sorted by term; `q` filters term and definition text.

## Profile and preferences

The single simulated practice profile. The email is a fictional
`.example` address; no account exists behind it.

```http
GET /api/v1/profile
PUT /api/v1/profile/preferences
```

```json
{
  "displayName": "Practice Investor",
  "email": "practice@northstar.example",
  "riskTolerance": "moderate",
  "goal": "Learn investing with simulated money",
  "emailNotifications": true,
  "priceAlertNotifications": true,
  "communityNotifications": false,
  "darkMode": false,
  "currency": "USD",
  "memberSinceUtc": "2026-12-31T21:00:00Z",
  "isSimulatedAccount": true
}
```

`PUT` accepts any subset of `displayName`, `riskTolerance`
(`conservative`, `moderate`, `growth`, `aggressive`), `goal`,
`emailNotifications`, `priceAlertNotifications`,
`communityNotifications`, `darkMode`, and `currency` (USD only;
simulated accounts are USD-only and other values are `422`). It returns
the full updated profile. Simulated labelling is not a preference and
cannot be turned off.

## Notifications

In-app notifications for the practice account: seeded welcome and
learn messages, plus generated ones for order fills, triggered alerts,
and recurring executions.

```http
GET  /api/v1/notifications
GET  /api/v1/notifications?unreadOnly=true
POST /api/v1/notifications/{id}/read
POST /api/v1/notifications/read-all
```

```json
{
  "id": "seed-note-1",
  "kind": "system",
  "title": "Welcome to Northstar Invest",
  "body": "This is a simulated practice account. Prices and companies are fictional; no real money moves.",
  "isRead": false,
  "createdAtUtc": "2026-12-29T21:00:00Z",
  "relatedSymbol": null
}
```

Newest first. `kind` is one of `orderFilled`, `alertTriggered`,
`recurringExecuted`, `community`, `system`, `learn` (serialized from
the domain enum). Marking one read returns it; read-all returns the
full list. Unknown id is `404`. Notifications are in-app only; nothing
is emailed or pushed.

---

## Worked example: a full practice session

```bash
BASE=http://localhost:5080

# 1. Confirm you are talking to the simulation
curl $BASE/api/v1/health
# {"status":"ok","mode":"simulated"}

# 2. Look at the catalog and the starting portfolio
curl $BASE/api/v1/assets/NOVA
curl $BASE/api/v1/portfolio

# 3. Watch an asset you are researching
curl -X PUT $BASE/api/v1/watchlist/WAVE

# 4. Place a simulated fractional buy with an idempotency key
curl -X POST $BASE/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: practice-session-0001" \
  -d '{ "symbol": "WAVE", "side": "buy", "amountUsd": 25 }'

# 5. Retry the exact same request (network blip, double tap):
#    same orderId comes back, no second fill
curl -X POST $BASE/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: practice-session-0001" \
  -d '{ "symbol": "WAVE", "side": "buy", "amountUsd": 25 }'

# 6. Confirm the new position and reduced cash
curl $BASE/api/v1/portfolio
```

## Compatibility rules for future changes

- Never remove or rename a field in `/api/v1`. Add fields freely; clients
  ignore what they do not know.
- Never change the meaning of a status code or an error `detail` that
  clients display. New validation rules are additive `422`s.
- Keep `mode: "simulated"` and `filled-simulated` semantics. If this API
  ever fronts real money, it is a different product behind a licensing
  gate, not a flag flip. See [Roadmap](roadmap.md).
- When an endpoint ships or changes shape, update the endpoint index
  and its section in this document in the same pull request, with tests.
