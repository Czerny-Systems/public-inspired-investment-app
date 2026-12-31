# Northstar Invest v1.0.0

**A complete, production-shaped investment app — black liquid glass, React frontend, C# backend, simulated market.**

> **Simulated data. No real money.** Northstar Invest is an original, Public-inspired design and engineering study by [Czerny Systems](https://www.czernysystems.com). Every company, price, balance, and post is sample data, labelled simulated. It is not a brokerage and cannot trade real securities.

Tag: `v1.0.0` · Date: 2026-12-31 · License: MIT

## Demo and screenshots

A phone showing the app — real captures of the built frontend, composited into a phone frame, cycling Home → Portfolio → Asset detail → Discover → Watchlists:

![Northstar Invest animated phone demo](https://raw.githubusercontent.com/Czerny-Systems/public-inspired-investment-app/main/docs/demo/demo.svg)

![Northstar Invest on phones — real captures composited into phone frames](https://raw.githubusercontent.com/Czerny-Systems/public-inspired-investment-app/main/docs/screenshots/hero-phones.svg)

More in the README: [Demo](https://github.com/Czerny-Systems/public-inspired-investment-app#1-demo) and [Screenshots](https://github.com/Czerny-Systems/public-inspired-investment-app#2-screenshots) — phone captures (390×844 @2x) for Home, Portfolio, Asset detail, Discover, Watchlists, Learn, Community, and Profile, plus desktop captures (1440×900, glass sidebar layout). All screenshots are real headless captures of the production build, never generated imagery. An MP4 version of the tour can be regenerated from source; see the README demo section.

## What is in this release

### Frontend — React + Vite + TypeScript, black liquid glass

Pure-black canvas with ambient aurora glows; translucent glass surfaces with backdrop blur and saturation; specular top-edge highlights; floating glass tab bar on phone and glass sidebar on desktop; glass bottom sheets and modals; springy transitions with full `prefers-reduced-motion` support plus an in-app toggle; adjustable glass intensity in settings. Mint marks gains, coral marks losses, and simulated labelling stays visible on every surface.

- **Home feed** — portfolio snapshot and chart, movers, watchlist preview, community highlights.
- **Portfolio** — allocation donut, performance chart, holdings with average cost and gain/loss, simulated cash.
- **Asset detail** — candlestick/line chart toggle, range chips (1W / 1M / 3M / ALL), stats, about, position, related assets.
- **Fractional simulated trading** — two-step review-and-confirm buy/sell by dollar amount, quick amounts, validation, idempotency key so retries fill once.
- **Discover** — debounced search, category filters, five sorts, top/bottom movers.
- **Watchlists** — multiple named lists, full CRUD, add/remove via sheet.
- **Orders and activity** — history with filter, search, and totals.
- **Recurring investments** — simulated schedules CRUD, pause/resume, monthly pace, due evaluation.
- **Price alerts** — CRUD, pause, one-shot trigger evaluation, notifications.
- **Learn** — 8 original articles, categories, search, glossary.
- **Community** — compose, like, comment threads, delete own posts, ranked feed with labelled simulated seed posts.
- **Profile and settings** — preferences, notification toggles, glass intensity, reduce motion, reset.
- **Onboarding** — 4-step skippable tour with progress ring, replayable.
- **Notifications** — sheet with unread state, mark read, read all.
- **Help and legal** — searchable FAQ; terms, privacy, and risk disclosure written for a simulation.
- **Routing** — deep-linkable routes, back/forward, per-route titles, 404.
- **Offline honesty** — labelled demo fallback and offline banner when the API is down; the UI never fakes a live connection or a successful trade.

Hand-rolled SVG charts (line, candlestick, donut, sparkline, bar) instead of a charting dependency. Accessibility: skip link, landmarks, labelled controls, switch/tab/dialog semantics, focus-visible rings, Escape-to-close sheets with focus return, arrow-key tabs, chart text alternatives, live regions for toasts, contrast-checked glass.

### Backend — C# ASP.NET Core

41 routes under `/api/v1` (plus root `/health`): assets and history, search, portfolio and holdings, watchlists CRUD, idempotent orders, recurring investments with evaluation, price alerts with evaluation, community feed, learn articles and glossary, profile preferences, and notifications.

- Layered Endpoints → Services → Domain/Data; backend defines truth for cash, holdings, and order validation — the frontend never invents a fill.
- 17 sample assets with deterministic, seeded price history, so tests and screenshots are reproducible.
- Orders validate against backend cash/holdings, respect configured minimum/ceiling, and are idempotent by `Idempotency-Key`.
- RFC 9457 problem-details errors, config-driven CORS, fixed-window rate limiting, security headers, structured request logging without bodies, Swagger in Development.
- Shared TypeScript contracts in `packages/shared` mirror the API DTOs; one source of truth, no duplicate logic.

### Docs, deployment, tests

- Docs suite under `docs/`: architecture, API reference, design system, testing, deployment, security, accessibility, performance, roadmap, FAQ, contributing guide, and six architecture decision records.
- Dockerfiles for web (nginx SPA) and API (multi-stage .NET, non-root), plus `docker-compose.yml` for the whole stack.
- **53 Vitest frontend tests passing**, production build clean (JS 247.91 kB / 76.34 kB gzip, CSS 16.34 kB / 4.43 kB gzip at this release build).
- **35 xUnit backend tests** covering order validation and idempotency, valuation and average-cost math, pricing determinism, alert trigger-once, recurring next-run/execution, search, feed ranking, and endpoint groups.

## Scale, measured

177 text files in the source tree (including the three workflow definitions, which activate once added to the repository — see Release automation below), about 12,201 lines of TypeScript, C#, CSS, and Markdown excluding the lockfile and binary demo assets. Measured at this release, not estimated: 53 frontend tests passing, 35 backend tests defined, 41 API routes under `/api/v1`, 17 sample assets, 8 learn articles.

## Run it (Git Bash)

Prerequisites: Node.js 20+, and the .NET 8 SDK for the backend.

```bash
# 1) Backend (terminal one)
cd apps/api/Northstar.Api
dotnet run --urls http://localhost:5080
# Swagger in Development: http://localhost:5080/swagger
# Health: http://localhost:5080/api/v1/health

# 2) Frontend (terminal two)
cd apps/web
npm install
npm run dev
# open http://localhost:5173
```

The frontend also runs standalone: with no API reachable it switches to clearly labelled demo data, so the full UI is explorable with `npm run dev` alone.

Whole stack in containers:

```bash
docker compose up --build
# Web http://localhost:8081 · API http://localhost:5080/api/v1/health
```

Tests and build:

```bash
cd apps/web && npm test && npm run build     # 53 Vitest tests, production build
dotnet test apps/api/Northstar.Api.Tests      # 35 xUnit tests
```

## Packages

Releases: https://github.com/Czerny-Systems/public-inspired-investment-app/releases
Packages: https://github.com/orgs/Czerny-Systems/packages

### npm — `@czerny-systems/northstar-shared@1.0.0`

The shared TypeScript contracts, built to ESM JavaScript plus type declarations (`dist/index.js`, `dist/index.d.ts`), published to GitHub Packages. GitHub Packages requires authentication even for public npm packages, so add a `.npmrc` next to your `package.json` (classic token with `read:packages`, supplied via environment, never committed):

```ini
@czerny-systems:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
npm install @czerny-systems/northstar-shared@1.0.0
```

```ts
import { API_BASE_PATH, SIMULATION_LIMITS, type Portfolio } from "@czerny-systems/northstar-shared";
```

### NuGet — `CzernySystems.Northstar.Api` 1.0.0

The C# ASP.NET Core API, MIT licensed, published to GitHub Packages:

```bash
dotnet add package CzernySystems.Northstar.Api --version 1.0.0 \
  --source https://nuget.pkg.github.com/Czerny-Systems/index.json
```

GitHub Packages requires authentication for NuGet restore too; keep the token in a user-level `nuget.config` or environment variable, never in a repository. Pack it yourself from source:

```bash
dotnet pack apps/api/Northstar.Api -c Release -o artifacts
# -> artifacts/CzernySystems.Northstar.Api.1.0.0.nupkg
```

### Release automation

`.github/workflows/release.yml` runs on a published release or `v*` tag: frontend `npm ci`, test, and build; backend `dotnet build`, `dotnet test`, and `dotnet pack`; shared package build and `npm pack`; outputs kept as workflow artifacts. `.github/workflows/publish-packages.yml` publishes both packages to GitHub Packages with the workflow `GITHUB_TOKEN` (`permissions: packages: write`, no stored secrets). These workflows activate once the workflow files are added to the repository with an account or token that has workflow permission; until then, `docs/deployment.md` gives the same pack and publish commands to run by hand, and no package should be assumed published until it appears on the packages page above.

## Honest limits

- **Simulated everything.** Companies, prices, balances, posts, and people are sample data. No invented users, returns, ratings, or testimonials — anywhere.
- **Not a brokerage.** Real trading requires broker-dealer licensing or a licensed partner, KYC/AML, market-data licenses, custody, and compliance. That gate is explicit in `docs/roadmap.md` and `docs/security.md`.
- **C# uncompiled in the authoring environment.** The backend was authored and reviewed where no .NET SDK was available, so it has not been compiled or test-run there. Your local `dotnet build` and `dotnet test` on the .NET 8 SDK are the verdict; the release workflow runs them in CI once activated.
- **One shared practice account, no authentication, in-memory state.** Deploying this publishes a simulated practice app; restarts reseed the portfolio. It is a demo, portfolio piece, or classroom system — not a public multi-user product, and it must never take real money.
- **Inspired by, not copied.** Original name, branding, copy, and screens. No third-party trademarks or proprietary content.

## Changelog

See [CHANGELOG.md](https://github.com/Czerny-Systems/public-inspired-investment-app/blob/main/CHANGELOG.md) for the full v1.0.0 entry in Keep a Changelog format.

---

Built by **Czerny Systems**, a software studio in Derry, New Hampshire, founded by Jerathel Czerny: custom web and mobile software, cloud architecture, API integration, and workflow automation — built by a founder you can actually reach.

- Website: https://www.czernysystems.com
- Email: czernysystems@gmail.com

*Northstar Invest — serious engineering, simulated market, honest labels.*
