# Northstar Invest

**A complete, production-shaped investment app — black liquid glass, React frontend, C# backend, simulated market.**

![Northstar Invest on phones — real captures composited into phone frames](docs/screenshots/hero-phones.svg)

> **Simulated data. No real money.** Northstar Invest is an original, Public-inspired design and engineering study by [Czerny Systems](https://www.czernysystems.com). Every company, price, balance, and post is sample data, labelled simulated. It is not a brokerage and cannot trade real securities. See [Honesty, scope, and the licensing gate](#18-honesty-scope-and-the-licensing-gate).

[![Frontend tests](https://img.shields.io/badge/frontend%20tests-53%20passing-brightgreen)](#13-testing)
[![Backend tests](https://img.shields.io/badge/backend%20tests-35%20xUnit-blue)](#13-testing)
[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

---

## Table of contents

1. [Demo](#1-demo)
2. [Screenshots](#2-screenshots)
3. [What this is — and what it is not](#3-what-this-is--and-what-it-is-not)
4. [Feature matrix](#4-feature-matrix)
5. [Design: black liquid glass](#5-design-black-liquid-glass)
6. [Architecture](#6-architecture)
7. [Tech stack](#7-tech-stack)
8. [Project structure](#8-project-structure)
9. [Getting started](#9-getting-started)
10. [Configuration and environment variables](#10-configuration-and-environment-variables)
11. [API reference summary](#11-api-reference-summary)
12. [Data model and simulated market](#12-data-model-and-simulated-market)
13. [Testing](#13-testing)
14. [Deployment and production checklist](#14-deployment-and-production-checklist)
15. [Security](#15-security)
16. [Accessibility](#16-accessibility)
17. [Performance](#17-performance)
18. [Honesty, scope, and the licensing gate](#18-honesty-scope-and-the-licensing-gate)
19. [Roadmap and contributing](#19-roadmap-and-contributing)
20. [License and about Czerny Systems](#20-license-and-about-czerny-systems)
21. [Releases and packages](#21-releases-and-packages)

---

## 1. Demo

A phone showing the app — real captures of the built frontend, composited into a phone frame, cycling Home → Portfolio → Asset detail → Discover → Watchlists:

![Northstar Invest animated phone demo](docs/demo/demo.svg)

Prefer video? An MP4 version of the same tour lives at `docs/demo/demo.mp4` in the source tree (binary files do not ride every publishing path; if it is absent from your clone, regenerate it — see [Screenshots](#2-screenshots)).

Regenerate every visual asset from the real app:

```bash
cd apps/web && npm run build && cd ../..
node scripts/capture-screenshots.mjs      # real headless captures, phone + desktop
python3 scripts/build-demo-assets.py      # phone frames, hero, animated demo, MP4
```

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 2. Screenshots

All screenshots are **real headless captures of the production build** — never generated imagery. Phone captures are 390×844 @2x; frames and captions are composited around them and labelled as such.

| Home | Portfolio | Asset detail | Discover |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/phone-home.svg) | ![Portfolio](docs/screenshots/phone-portfolio.svg) | ![Asset detail](docs/screenshots/phone-asset.svg) | ![Discover](docs/screenshots/phone-discover.svg) |

| Watchlists | Learn | Community | Profile |
| --- | --- | --- | --- |
| ![Watchlists](docs/screenshots/phone-watchlist.svg) | ![Learn](docs/screenshots/phone-learn.svg) | ![Community](docs/screenshots/phone-community.svg) | ![Profile](docs/screenshots/phone-profile.svg) |

Desktop (1440×900, glass sidebar layout):

![Desktop home](docs/screenshots/desktop-home.svg)

![Desktop portfolio](docs/screenshots/desktop-portfolio.svg)

![Desktop discover](docs/screenshots/desktop-discover.svg)

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 3. What this is — and what it is not

Northstar Invest is a deliberate, full-system practice build: the complete shape of a modern investing product — feed, portfolio, fractional trading flow, watchlists, recurring investments, alerts, education, community, settings, onboarding, legal — engineered end to end with a real frontend, a real backend, real tests, and real deployment artifacts.

- **It is** original branding, copy, and code, inspired by the design quality of modern investing apps.
- **It is** production-shaped: versioned API, idempotent orders, problem-details errors, rate limiting, Docker, CI definition, docs, ADRs.
- **It is not** a brokerage. No real money, no real market data, no real users, no returns. Licensing, KYC/AML, and market-data agreements are the explicit gate between this study and a real product ([§18](#18-honesty-scope-and-the-licensing-gate)).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 4. Feature matrix

| Area | What is implemented | Frontend | Backend |
| --- | --- | :---: | :---: |
| Home feed | Portfolio snapshot + chart, movers, watchlist preview, community highlights | ✅ | ✅ |
| Portfolio | Allocation donut, performance chart, holdings with avg cost and gain/loss, cash | ✅ | ✅ |
| Asset detail | Candlestick/line toggle, range chips, stats, about, position, related assets | ✅ | ✅ |
| Fractional trading | Two-step review-and-confirm buy/sell by dollar amount, quick amounts, validation, idempotency key | ✅ | ✅ |
| Discover | Debounced search, category filters, five sorts, top/bottom movers | ✅ | ✅ |
| Watchlists | Multiple named lists, full CRUD, add/remove via sheet | ✅ | ✅ |
| Orders & activity | History with filter, search, totals | ✅ | ✅ |
| Recurring investments | Simulated schedules CRUD, pause/resume, monthly pace, due evaluation | ✅ | ✅ |
| Price alerts | CRUD, pause, one-shot trigger evaluation, notifications | ✅ | ✅ |
| Learn | 8 original articles, categories, search, 16–24 term glossary | ✅ | ✅ |
| Community | Compose, like, comment threads, delete own, ranked feed | ✅ | ✅ |
| Profile & settings | Preferences, notification toggles, glass intensity, reduce motion, reset | ✅ | ✅ |
| Onboarding | 4-step skippable tour, progress ring, replayable | ✅ | — |
| Notifications | Sheet with unread state, mark read / read all | ✅ | ✅ |
| Help & legal | Searchable FAQ; terms, privacy, risk disclosure for a simulation | ✅ | — |
| Routing | Deep-linkable routes, back/forward, per-route titles, 404 | ✅ | — |
| Offline honesty | Labelled demo fallback + offline banner when API is down | ✅ | — |

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 5. Design: black liquid glass

iPhone-style liquid glass, rendered in black: a pure-black canvas with ambient aurora glows; translucent glass surfaces with backdrop blur and saturation; specular top-edge highlights and refraction-style layered gradients; a floating glass tab bar on phone and a glass sidebar on desktop; glass bottom sheets and modals; springy transitions with full `prefers-reduced-motion` support plus an in-app toggle; adjustable glass intensity in settings. Mint marks gains, coral marks losses, and simulated labelling stays visible on every surface.

Full tokens, glass recipe, typography, spacing, motion, and do/don't rules: [docs/design-system.md](docs/design-system.md) and [ADR 0005](docs/adr/0005-liquid-glass-design.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 6. Architecture

```mermaid
flowchart LR
    subgraph Client
        WEB["apps/web<br/>React + Vite + TypeScript<br/>black liquid glass UI"]
    end
    subgraph Server
        API["apps/api<br/>C# ASP.NET Core<br/>/api/v1 versioned API"]
        STORE["Simulation store<br/>seeded, thread-safe<br/>deterministic prices"]
        API --> STORE
    end
    SHARED["packages/shared<br/>TypeScript contracts"]
    WEB -->|"HTTPS JSON<br/>idempotent orders"| API
    SHARED -.-> WEB
    SHARED -.-> API
```

- **Backend defines truth.** Cash, holdings, and order validation live server-side; the frontend never invents a fill.
- **Honest degradation.** When the API is offline the UI says so and labels demo data — it never fakes a live connection or a successful trade.
- **One source of truth.** Shared contracts in `packages/shared`, one nav model, one entity→DTO mapping place, shared UI primitives — no duplicate logic.
- Deep dive: [docs/architecture.md](docs/architecture.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 7. Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, TypeScript, hand-rolled SVG charts (line, candlestick, donut, sparkline, bar) |
| Backend | C# / ASP.NET Core minimal APIs, layered Endpoints → Services → Domain/Data |
| Contracts | `packages/shared` TypeScript types mirroring API DTOs |
| Tests | Vitest (frontend), xUnit (backend) |
| Deployment | Docker (nginx SPA + multi-stage .NET), docker-compose |
| Docs | Markdown suite + ADRs under `docs/` |

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 8. Project structure

The complete tree — 177 text files in the source tree (including the three workflow definitions, which activate once added to the repository — see [§21](#21-releases-and-packages)), about 12,201 lines of TypeScript, C#, CSS, and Markdown (excluding the lockfile and binary demo assets), measured at v1.0.0:

```text
public-inspired-investment-app/
├── .dockerignore
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   ├── config.yml
│   │   ├── feature_request.md
│   ├── pull_request_template.md
│   ├── workflows/
│   │   ├── ci.yml
│   │   ├── publish-packages.yml
│   │   ├── release.yml
├── .gitignore
├── CHANGELOG.md
├── LICENSE
├── README.md
├── RELEASE-v1.0.0.md
├── apps/
│   ├── api/
│   │   ├── .dockerignore
│   │   ├── Dockerfile
│   │   ├── Northstar.Api.Tests/
│   │   │   ├── EndpointTests.cs
│   │   │   ├── Northstar.Api.Tests.csproj
│   │   │   ├── OrderTests.cs
│   │   │   ├── ServiceTests.cs
│   │   ├── Northstar.Api/
│   │   │   ├── Configuration/
│   │   │   │   ├── ApiOptions.cs
│   │   │   ├── Data/
│   │   │   │   ├── SeedData.cs
│   │   │   │   ├── SimulationStore.cs
│   │   │   ├── Domain/
│   │   │   │   ├── DomainModels.cs
│   │   │   ├── Dtos/
│   │   │   │   ├── Dtos.cs
│   │   │   ├── Endpoints/
│   │   │   │   ├── AlertEndpoints.cs
│   │   │   │   ├── AssetEndpoints.cs
│   │   │   │   ├── EndpointExtensions.cs
│   │   │   │   ├── FeedEndpoints.cs
│   │   │   │   ├── HealthEndpoints.cs
│   │   │   │   ├── LearnEndpoints.cs
│   │   │   │   ├── NotificationEndpoints.cs
│   │   │   │   ├── OrderEndpoints.cs
│   │   │   │   ├── PortfolioEndpoints.cs
│   │   │   │   ├── ProfileEndpoints.cs
│   │   │   │   ├── RecurringEndpoints.cs
│   │   │   │   ├── SearchEndpoints.cs
│   │   │   │   ├── WatchlistEndpoints.cs
│   │   │   ├── Middleware/
│   │   │   │   ├── Middleware.cs
│   │   │   ├── Northstar.Api.csproj
│   │   │   ├── Program.cs
│   │   │   ├── Services/
│   │   │   │   ├── AlertService.cs
│   │   │   │   ├── FeedService.cs
│   │   │   │   ├── Mapping.cs
│   │   │   │   ├── OrderService.cs
│   │   │   │   ├── PortfolioService.cs
│   │   │   │   ├── PricingService.cs
│   │   │   │   ├── RecurringService.cs
│   │   │   │   ├── SearchService.cs
│   │   │   ├── Validation/
│   │   │   │   ├── Validation.cs
│   │   │   ├── appsettings.Production.json
│   │   │   ├── appsettings.json
│   ├── web/
│   │   ├── .dockerignore
│   │   ├── .env.example
│   │   ├── Dockerfile
│   │   ├── index.html
│   │   ├── nginx.conf
│   │   ├── package.json
│   │   ├── public/
│   │   │   ├── favicon.svg
│   │   ├── src/
│   │   │   ├── App.tsx
│   │   │   ├── components/
│   │   │   │   ├── charts/
│   │   │   │   │   ├── BarChart.tsx
│   │   │   │   │   ├── CandlestickChart.tsx
│   │   │   │   │   ├── DonutChart.tsx
│   │   │   │   │   ├── LineChart.tsx
│   │   │   │   │   ├── Sparkline.tsx
│   │   │   │   │   ├── chartMath.test.ts
│   │   │   │   │   ├── chartMath.ts
│   │   │   │   ├── layout/
│   │   │   │   │   ├── AppShell.tsx
│   │   │   │   │   ├── FloatingTabBar.tsx
│   │   │   │   │   ├── Sidebar.tsx
│   │   │   │   │   ├── TopBar.tsx
│   │   │   │   │   ├── nav.ts
│   │   │   │   ├── ui/
│   │   │   │   │   ├── AssetRow.tsx
│   │   │   │   │   ├── Avatar.tsx
│   │   │   │   │   ├── Chip.tsx
│   │   │   │   │   ├── EmptyState.tsx
│   │   │   │   │   ├── GlassButton.tsx
│   │   │   │   │   ├── GlassCard.tsx
│   │   │   │   │   ├── ProgressRing.tsx
│   │   │   │   │   ├── SearchInput.tsx
│   │   │   │   │   ├── SectionHeader.tsx
│   │   │   │   │   ├── Sheet.tsx
│   │   │   │   │   ├── SimulatedBadge.tsx
│   │   │   │   │   ├── Skeleton.tsx
│   │   │   │   │   ├── Tabs.tsx
│   │   │   │   │   ├── Toast.tsx
│   │   │   │   │   ├── Toggle.tsx
│   │   │   │   │   ├── ui.test.tsx
│   │   │   ├── data/
│   │   │   │   ├── learn.ts
│   │   │   │   ├── seed.ts
│   │   │   ├── features/
│   │   │   │   ├── alerts/
│   │   │   │   │   ├── AlertsPage.tsx
│   │   │   │   ├── asset/
│   │   │   │   │   ├── AssetPage.tsx
│   │   │   │   │   ├── TradeSheet.tsx
│   │   │   │   ├── community/
│   │   │   │   │   ├── CommunityPage.tsx
│   │   │   │   ├── discover/
│   │   │   │   │   ├── DiscoverPage.tsx
│   │   │   │   ├── help/
│   │   │   │   │   ├── HelpPage.tsx
│   │   │   │   ├── home/
│   │   │   │   │   ├── HomePage.tsx
│   │   │   │   ├── learn/
│   │   │   │   │   ├── ArticlePage.tsx
│   │   │   │   │   ├── LearnPage.tsx
│   │   │   │   ├── legal/
│   │   │   │   │   ├── LegalPage.tsx
│   │   │   │   │   ├── NotFoundPage.tsx
│   │   │   │   ├── onboarding/
│   │   │   │   │   ├── Onboarding.tsx
│   │   │   │   ├── orders/
│   │   │   │   │   ├── OrdersPage.tsx
│   │   │   │   ├── portfolio/
│   │   │   │   │   ├── PortfolioPage.tsx
│   │   │   │   ├── profile/
│   │   │   │   │   ├── ProfilePage.tsx
│   │   │   │   ├── recurring/
│   │   │   │   │   ├── RecurringPage.tsx
│   │   │   │   ├── watchlist/
│   │   │   │   │   ├── WatchlistPage.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useDebouncedValue.ts
│   │   │   │   ├── useHashRoute.ts
│   │   │   │   ├── useLocalStorage.ts
│   │   │   │   ├── useMediaQuery.ts
│   │   │   │   ├── useOnlineStatus.ts
│   │   │   ├── main.tsx
│   │   │   ├── services/
│   │   │   │   ├── api.test.ts
│   │   │   │   ├── api.ts
│   │   │   │   ├── storage.ts
│   │   │   ├── state/
│   │   │   │   ├── AppContext.tsx
│   │   │   │   ├── logic.test.ts
│   │   │   │   ├── logic.ts
│   │   │   ├── styles/
│   │   │   │   ├── base.css
│   │   │   │   ├── components.css
│   │   │   │   ├── glass.css
│   │   │   │   ├── layout.css
│   │   │   │   ├── tokens.css
│   │   │   ├── types.ts
│   │   │   ├── utils/
│   │   │   │   ├── catalog.ts
│   │   │   │   ├── dates.ts
│   │   │   │   ├── format.test.ts
│   │   │   │   ├── format.ts
│   │   │   │   ├── math.test.ts
│   │   │   │   ├── math.ts
│   │   │   ├── vite-env.d.ts
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
├── docker-compose.yml
├── docs/
│   ├── README.md
│   ├── accessibility.md
│   ├── adr/
│   │   ├── 0001-monorepo.md
│   │   ├── 0002-react-frontend.md
│   │   ├── 0003-csharp-backend.md
│   │   ├── 0004-simulated-data.md
│   │   ├── 0005-liquid-glass-design.md
│   │   ├── 0006-idempotent-orders.md
│   ├── api-reference.md
│   ├── architecture.md
│   ├── contributing.md
│   ├── demo/
│   │   ├── demo.svg
│   ├── deployment.md
│   ├── design-system.md
│   ├── faq.md
│   ├── performance.md
│   ├── roadmap.md
│   ├── screenshots/
│   │   ├── desktop-discover.svg
│   │   ├── desktop-home.svg
│   │   ├── desktop-portfolio.svg
│   │   ├── hero-phones.svg
│   │   ├── phone-asset.svg
│   │   ├── phone-community.svg
│   │   ├── phone-discover.svg
│   │   ├── phone-home.svg
│   │   ├── phone-learn.svg
│   │   ├── phone-portfolio.svg
│   │   ├── phone-profile.svg
│   │   ├── phone-watchlist.svg
│   ├── security.md
│   ├── testing.md
├── package.json
├── packages/
│   ├── shared/
│   │   ├── LICENSE
│   │   ├── README.md
│   │   ├── dist/
│   │   │   ├── index.d.ts
│   │   │   ├── index.js
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   ├── tsconfig.json
├── scripts/
│   ├── build-demo-assets.py
│   ├── capture-screenshots.mjs
```

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 9. Getting started

Prerequisites: Node.js 20+, and the .NET 8 SDK for the backend. Commands are Git Bash friendly.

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

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 10. Configuration and environment variables

| Variable | Where | Purpose | Default |
| --- | --- | --- | --- |
| `VITE_API_BASE` | `apps/web/.env` | API base URL the frontend calls | `http://localhost:5080/api/v1` |
| `ASPNETCORE_ENVIRONMENT` | API host | `Development` enables Swagger by default | `Production` in Docker |
| `Cors:AllowedOrigins` | `appsettings.json` | Allowed frontend origins (no hardcoded origins in code) | localhost dev origins |
| `Swagger:Enabled` | `appsettings.json` | Force OpenAPI UI outside Development | `false` |
| `RateLimit:*` | `appsettings.json` | Fixed-window request limits | see appsettings |
| `Simulation:*` | `appsettings.json` | Seed, order minimum/ceiling | $1 min / $100k ceiling |

No secrets are required to run this project, and none are committed. See `apps/web/.env.example`.

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 11. API reference summary

41 routes under `/api/v1` (plus root `/health`). Highlights:

| Area | Routes |
| --- | --- |
| Health | `GET /health`, `GET /api/v1/health` |
| Assets | `GET /assets`, `GET /assets/{symbol}`, `GET /assets/{symbol}/history?range=1W\|1M\|3M\|ALL` |
| Search | `GET /search?q=&category=&sort=` |
| Portfolio | `GET /portfolio`, `GET /holdings` |
| Watchlists | `GET/POST /watchlists`, `GET/PUT/DELETE /watchlists/{id}`, symbol add/remove |
| Orders | `GET /orders`, `POST /orders` with `Idempotency-Key` — retries fill once |
| Recurring | `GET/POST /recurring`, `PUT/DELETE /recurring/{id}`, `POST /recurring/evaluate` |
| Alerts | `GET/POST /alerts`, `PUT/DELETE /alerts/{id}`, `POST /alerts/evaluate` |
| Feed | `GET /feed?sort=ranked\|recent`, `POST /feed/posts`, like toggle, comments |
| Learn | `GET /learn/articles`, `GET /learn/articles/{slug}`, `GET /learn/glossary?q=` |
| Profile | `GET /profile`, `PUT /profile/preferences` |
| Notifications | `GET /notifications`, mark read, read all |

Errors are RFC 9457 problem details. Full reference with examples: [docs/api-reference.md](docs/api-reference.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 12. Data model and simulated market

- 17 sample assets with deterministic, seeded price history (same seed → same series, so tests and screenshots are reproducible).
- One shared practice account: seeded cash, holdings, two watchlists, a recurring plan, an alert, notifications, six labelled simulated community posts, eight learn articles, and a glossary.
- Orders validate against backend cash/holdings truth, respect configured minimum/ceiling, and are idempotent by key.
- Every payload that describes simulated state says so (`isSimulated`), and the UI repeats that label on every surface.

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 13. Testing

```bash
cd apps/web && npm test && npm run build     # 53 Vitest tests, production build
dotnet test apps/api/Northstar.Api.Tests      # 35 xUnit tests
```

- Frontend: utils/math/formatting/dates, chart geometry, state transitions, API normalizers, component semantics, routing — **53 passing**, production build clean (JS ≈248 kB / 76 kB gzip).
- Backend: order validation and idempotency, valuation and average-cost math, pricing determinism, alert trigger-once, recurring next-run/execution, search, feed ranking, endpoint groups — **35 xUnit tests**.
- Honest caveat: the C# suite must be run on a machine with the .NET 8 SDK; it was authored and reviewed for correctness in an environment without one. Your local `dotnet test` is the verdict.
- Strategy and coverage map: [docs/testing.md](docs/testing.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 14. Deployment and production checklist

- Dockerfiles for web (nginx, SPA fallback) and API (multi-stage, non-root), `docker-compose.yml` for the whole stack.
- CI definition at `.github/workflows/ci.yml` (note: if your clone lacks it, the publishing token lacked workflow permission — add it via the GitHub web UI or `git push` to activate CI).
- Operator steps for a real deployment — domain, TLS, reverse proxy, log aggregation, backups once persistence exists — are separated from what is already done in [docs/deployment.md](docs/deployment.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 15. Security

Security headers, config-driven CORS, fixed-window rate limiting, problem-details errors without internals, structured request logging without bodies, no secrets in code or repo, and a simulation-appropriate threat model. What real money would additionally require — auth, persistence, encryption, audit, licensing — is spelled out in [docs/security.md](docs/security.md), not hand-waved.

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 16. Accessibility

Skip link, landmarks, labelled controls, switch/tab/dialog semantics, focus-visible rings, Escape-to-close sheets with focus return, arrow-key tabs, chart text alternatives with values, live regions for toasts, contrast-checked glass, reduced-motion support. Detail: [docs/accessibility.md](docs/accessibility.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 17. Performance

Measured, not invented: production JS ≈248 kB (76 kB gzip), CSS ≈16 kB (4.4 kB gzip) at last build; hand-rolled SVG charts instead of a charting dependency; request timeouts and skeleton states instead of spinners-forever. Budgets and re-measure commands: [docs/performance.md](docs/performance.md).

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 18. Honesty, scope, and the licensing gate

- **Simulated everything.** Companies, prices, balances, posts, and people are sample data. No invented users, returns, ratings, or testimonials — anywhere.
- **Not a brokerage.** Real trading requires broker-dealer licensing or a licensed partner, KYC/AML, market-data licenses, custody, and compliance. That gate is explicit in [docs/roadmap.md](docs/roadmap.md) and [docs/security.md](docs/security.md).
- **Inspired by, not copied.** Original name, branding, copy, and screens. No third-party trademarks or proprietary content.
- **Complete minus licensing and money.** Everything else — product surface, API, tests, deployment, docs — is built as if it were real, because the engineering discipline is the point.

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 19. Roadmap and contributing

Roadmap phases and the licensing gate: [docs/roadmap.md](docs/roadmap.md). Architecture decisions: [docs/adr/](docs/adr/). Contribution workflow and standards: [docs/contributing.md](docs/contributing.md). Issue and pull-request templates are ready under `.github/`.

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 20. License and about Czerny Systems

MIT — see [LICENSE](LICENSE).

Built by **Czerny Systems**, a software studio in Derry, New Hampshire, founded by Jerathel Czerny: custom web and mobile software, cloud architecture, API integration, and workflow automation — built by a founder you can actually reach.

- Website: https://www.czernysystems.com
- Email: czernysystems@gmail.com
- Docs index: [docs/README.md](docs/README.md)

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>

## 21. Releases and packages

Version **1.0.0** (2026-12-31) is the first tagged release. Full notes:
[RELEASE-v1.0.0.md](RELEASE-v1.0.0.md); history in
[CHANGELOG.md](CHANGELOG.md).

- Releases: https://github.com/Czerny-Systems/public-inspired-investment-app/releases
- Packages: https://github.com/orgs/Czerny-Systems/packages

Two packages publish to GitHub Packages from this repository. Both carry
simulated data only; neither connects to a real broker or real money.

### npm: `@czerny-systems/northstar-shared`

The shared TypeScript contracts (`packages/shared`), built to ESM
JavaScript plus type declarations. GitHub Packages requires
authentication even for public npm packages, so add a `.npmrc` next to
your `package.json` (classic token with `read:packages`, supplied via
environment, never committed):

```ini
@czerny-systems:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
npm install @czerny-systems/northstar-shared@1.0.0
```

### NuGet: `CzernySystems.Northstar.Api`

The C# ASP.NET Core API (`apps/api/Northstar.Api`), version 1.0.0, MIT.

```bash
dotnet add package CzernySystems.Northstar.Api --version 1.0.0 \
  --source https://nuget.pkg.github.com/Czerny-Systems/index.json
```

GitHub Packages requires authentication for NuGet restore too; keep the
token in a user-level `nuget.config` or environment variable.

### How a release is cut

`.github/workflows/release.yml` runs on a published release or `v*` tag:
frontend `npm ci`, test, and build; backend `dotnet build`, `dotnet
test`, and `dotnet pack`; shared package build and `npm pack`; outputs
kept as workflow artifacts. `.github/workflows/publish-packages.yml`
then publishes both packages to GitHub Packages with the workflow
`GITHUB_TOKEN` (`permissions: packages: write`). Honest note: these
workflows activate once the workflow files are added to the repository
with an account or token that has workflow permission (GitHub web UI or
a regular `git push`); until then, [docs/deployment.md](docs/deployment.md)
gives the same pack and publish commands to run by hand, and no package
should be assumed published until it appears on the packages page above.

*Northstar Invest — serious engineering, simulated market, honest labels.*

<p align="center"><a href="#table-of-contents"><img src="docs/assets/back-to-top.svg" alt="⬆ Back to top" width="180"/></a></p>
