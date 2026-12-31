# Changelog

All notable changes to Northstar Invest are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **Simulated data. No real money.** Northstar Invest is an original,
> Public-inspired design and engineering study by
> [Czerny Systems](https://www.czernysystems.com). It is not a brokerage
> and cannot trade real securities.

## [Unreleased]

## [1.0.0] - 2026-12-31

First tagged release: the complete simulated investing app, frontend and
backend, with publishable packages and release automation defined.

### Added

- **Black liquid glass frontend** (React + Vite + TypeScript): pure-black
  canvas with ambient aurora glows, translucent glass surfaces with
  backdrop blur and saturation, floating glass tab bar on phone, glass
  sidebar on desktop, glass bottom sheets and modals, adjustable glass
  intensity, and full `prefers-reduced-motion` support plus an in-app
  toggle.
- **Home feed** with portfolio snapshot and chart, movers, watchlist
  preview, and community highlights.
- **Portfolio** with allocation donut, performance chart, holdings with
  average cost and gain/loss, and simulated cash.
- **Asset detail** with candlestick/line chart toggle, range chips
  (1W / 1M / 3M / ALL), stats, about, position, and related assets for
  17 sample assets with deterministic, seeded price history.
- **Fractional simulated trading**: two-step review-and-confirm buy/sell
  by dollar amount, quick amounts, validation, and idempotency keys so
  retries fill once.
- **Discover** with debounced search, category filters, five sorts, and
  top/bottom movers.
- **Watchlists**: multiple named lists with full CRUD and add/remove via
  sheet.
- **Orders and activity** history with filter, search, and totals.
- **Recurring investments**: simulated schedules CRUD, pause/resume,
  monthly pace, and due evaluation.
- **Price alerts**: CRUD, pause, one-shot trigger evaluation, and
  notifications.
- **Learn**: 8 original articles with categories and search, plus a
  glossary.
- **Community**: compose, like, comment threads, delete own posts, and a
  ranked feed seeded with labelled simulated posts.
- **Profile and settings**: preferences, notification toggles, glass
  intensity, reduce motion, and reset.
- **Onboarding**: 4-step skippable tour with progress ring, replayable.
- **Notifications** sheet with unread state, mark read, and read all.
- **Help and legal**: searchable FAQ; terms, privacy, and risk disclosure
  written for a simulation.
- **Routing**: deep-linkable routes, back/forward, per-route titles, 404.
- **Offline honesty**: labelled demo fallback and offline banner when
  the API is down; the UI never fakes a live connection or a fill.
- **C# ASP.NET Core backend** (`apps/api`): 41 routes under `/api/v1`
  (plus root `/health`) across layered Endpoints, Services, Domain, and
  Data; backend-defined truth for cash, holdings, and order validation;
  RFC 9457 problem-details errors; config-driven CORS; fixed-window rate
  limiting; security headers; structured request logging without bodies;
  Swagger in Development.
- **Shared contracts** (`packages/shared`): TypeScript types mirroring
  the API DTOs, now publishable as
  `@czerny-systems/northstar-shared@1.0.0` to GitHub Packages
  (`https://npm.pkg.github.com`) with built ESM output and type
  declarations.
- **NuGet package metadata** on the API project:
  `CzernySystems.Northstar.Api` 1.0.0, MIT, ready for `dotnet pack` and
  publishing to GitHub Packages.
- **Release automation definitions**: `.github/workflows/release.yml`
  (frontend install/test/build, backend build/test/pack on release or
  `v*` tag) and `.github/workflows/publish-packages.yml` (publish the
  npm and NuGet packages to GitHub Packages with `GITHUB_TOKEN`). These
  activate once the workflow files are added to the repository with a
  token or account that has workflow permission.
- **Real demo assets**: headless captures of the production build
  composited into phone frames, an animated phone demo, desktop
  screenshots, and regeneration scripts.
- **Docs suite**: architecture, API reference, design system, testing,
  deployment, security, accessibility, performance, roadmap, FAQ,
  contributing guide, and six architecture decision records.
- **Deployment artifacts**: Dockerfiles for web (nginx SPA) and API
  (multi-stage .NET, non-root), plus `docker-compose.yml`.
- **Tests**: 53 Vitest frontend tests passing with a clean production
  build; 35 xUnit backend tests covering order validation and
  idempotency, valuation math, pricing determinism, alerts, recurring
  execution, search, feed ranking, and endpoint groups.

### Notes

- Simulated data throughout: every company, price, balance, and post is
  sample data, labelled simulated. Not a brokerage; no real money, no
  real market data, no real users, no returns.
- The C# backend was authored and reviewed in an environment without
  the .NET SDK, so it is uncompiled there; run `dotnet test` on a
  machine with the .NET 8 SDK for the verdict.
- Version 1.0.0 is set across the root `package.json`,
  `apps/web/package.json`, `packages/shared/package.json`, and the API
  project file.

[Unreleased]: https://github.com/Czerny-Systems/public-inspired-investment-app/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Czerny-Systems/public-inspired-investment-app/releases/tag/v1.0.0
