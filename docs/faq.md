# FAQ

## Product questions

### What is Northstar Invest?

A simulated investing practice app by Czerny Systems
(<https://www.czernysystems.com>): portfolio, allocation, watchlist,
discovery and search, asset detail charts, a social-style practice feed,
and a fractional buy/sell flow validated by a real C# backend. The design
is an original black liquid glass theme. It is a design and engineering
study inspired by the clean design language of modern investing apps.

### Is this a real brokerage? Can I invest real money?

No, and no. Northstar Invest is not a brokerage, is not affiliated with
or endorsed by Public or any other brokerage, holds no real money, and
places no real orders. Every company, price, holding, and return is
fictional simulated data for practice. Nothing in the app is financial
advice. Real trading would require broker-dealer licensing or a licensed
partner, identity verification, and market-data licenses. That is
explicitly out of scope; see the licensing gate in the
[roadmap](roadmap.md).

### Are the companies and prices real?

No. Nova Semiconductor, Atlas Cloud Systems, Comet Coin, and the rest of
the ten-asset catalog are fictional. Prices come from a deterministic
simulated walk, identical on every run, so demos and tests are stable.
Prices do not move during a session in the current version. A ticking
simulated market is a roadmap phase and will stay labelled simulated.

### What does "Demo data (API offline)" mean?

The frontend tried to load assets, portfolio, and watchlist from the C#
API and could not reach it, so it fell back to a built-in copy of the
same simulated catalog and says so in the header. Orders placed in demo
mode fill locally and are labelled demo fills. Start the API and reload
to get backend-validated orders; the badge will read "Connected to C#
API". The app never silently substitutes demo data for backend data.

### Why did my portfolio reset?

State lives in the API's memory and reseeds on restart: $1,250.00 of
simulated cash, the four seeded holdings, and the starting watchlist.
That determinism is intentional for a practice app. Persistence with
PostgreSQL is Phase 1 of the [roadmap](roadmap.md).

### Does everyone share the same portfolio?

In the current version, yes. There is no authentication and one shared
practice account. Anyone who can reach a deployed API can trade in it.
That is fine for a local run or a public demo, and it is exactly why
authentication and per-user portfolios are a roadmap phase before any
real users. Do not deploy this as a personal account product.

### How do fractional orders work here?

You enter a dollar amount, review the estimated shares at the simulated
price, and confirm. The backend checks the amount against your
simulated cash for a buy, or the value you hold for a sell, then fills
at the catalog price. Shares are fractional to six decimal places.
There is a $100,000 simulated per-order ceiling as a practice
guardrail.

### What happens if I double-tap Confirm, or my connection drops mid-order?

Every order carries an idempotency key generated before the first
attempt. If the same key is submitted again, the backend returns the
original fill with the same order id instead of filling twice. Retrying
is safe by design. See [ADR 0006](adr/0006-idempotent-orders.md).

### Is my data collected?

No. There are no accounts, cookies, analytics, or third-party requests.
The only outbound link is to <https://www.czernysystems.com>. A deployed
API logs simulated order activity and, through normal platform logging,
client IP addresses; treat those logs as operational data. See
[Security](security.md).

### Can I use this to teach investing?

Yes, that is a good use. The deterministic catalog means a whole class
sees identical numbers, the reset-on-restart behavior gives everyone a
clean start, and the honest labelling keeps the line between practice
and real markets clear. It teaches mechanics and habits, not what to
buy; keep the not-financial-advice framing when you present it.

## Developer questions

### How do I run it?

Node.js 20+ and the .NET 8 SDK, or Docker. Full instructions are in the
[documentation index](README.md#quick-orientation) and
[Deployment](deployment.md). Short version: `docker compose up --build`
from the repository root, then open http://localhost:8081.

### Why React on the front and C# on the back?

Because the project is deliberate skill-building across a real stack
boundary: a typed TypeScript frontend, a strongly typed ASP.NET Core
backend with `decimal` money math, and a shared contract package between
them. The reasoning is recorded in [ADR 0002](adr/0002-react-frontend.md)
and [ADR 0003](adr/0003-csharp-backend.md).

### Where is the API contract?

The [API reference](api-reference.md) documents every endpoint,
with examples and error semantics. The
TypeScript contracts live in `packages/shared/src/index.ts` and are
mirrored by the C# records in `apps/api/Northstar.Api/Dtos/Dtos.cs`.
Swagger UI is available in Development, or with `Swagger__Enabled=true`.

### I called a documented endpoint and got 404. Why?

Check the exact route in the endpoint index at the top of the
[API reference](api-reference.md): watchlists are plural
(`/api/v1/watchlists`) with legacy singular routes kept for the primary
list, holdings live at `/api/v1/holdings`, learn articles at
`/api/v1/learn/articles`, and feed posts at `/api/v1/feed/posts`.
Unknown symbols, ids, and slugs also return 404 problem details with a
`detail` naming what was not found.

### Is search client-side or server-side?

Both. The web app filters the loaded catalog instantly for responsive
typing, and `GET /api/v1/search` provides the same matching server-side
with category filtering and sorting for API clients. Keeping the
semantics identical on both sides is a tested rule.

### Why is there no database?

A single practice portfolio with deterministic reseed is better served
by an in-memory store than by a database that adds deployment weight and
state drift to every demo. The store sits behind a clean shape so
PostgreSQL can replace it in Phase 1 without changing validation or
idempotency rules. See [Architecture](architecture.md).

### Why is the catalog defined in both C# and TypeScript?

Demo mode must work with no backend at all, so the frontend carries the
same seeded catalog. The duplication is bounded and governed: identical
symbols, order, and literals, changed together in one pull request. The
backend copy is the truth whenever the API is up.

### How do I point the frontend at a deployed API?

Set `VITE_API_BASE` at build time to the API's public origin and rebuild
the web bundle, and set the API's `Cors__AllowedOrigins__0` to the
frontend origin. Or serve both from one hostname behind a proxy and
skip CORS entirely. Details and a production checklist are in
[Deployment](deployment.md). Remember `VITE_*` values ship to browsers;
never put a secret in one.

### How do I run the tests?

`npm test` in `apps/web` for the Vitest suite;
`dotnet test apps/api/Northstar.Api.Tests` for the xUnit suite. What
each suite covers, and what it does not, is in [Testing](testing.md).

### Can I add a real market-data feed or real trading?

Not in this product. Real prices are licensed content and real trading
is a regulated activity. Contributions that connect real money, real
orders, or real market data will not be merged. Simulated price ticks
are welcome in their roadmap phase, with labelling intact.

### How do I contribute?

Read [Contributing](contributing.md). The short version: smallest honest
change, tests in the same pull request, docs updated to match reality,
backend defines truth, no secrets, no fake success, no invented numbers.

### What license is this under?

MIT. See the `LICENSE` file in the repository root.
