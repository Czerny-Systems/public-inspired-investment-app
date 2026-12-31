# Contributing

Northstar Invest is a Czerny Systems practice project: a simulated
investing app built to production standards within an honest scope. The
standards are the point. A contribution that adds a feature by faking
state, hardcoding a secret, skipping tests, or implying real trading will
be sent back, however polished it looks. This document explains the
workflow and the rules so review is predictable.

Repository: <https://github.com/Czerny-Systems/public-inspired-investment-app>
Company: <https://www.czernysystems.com>

## Before you start

- Read the [architecture](architecture.md) and the ADR for the area you
  are touching. Decisions recorded there are not re-litigated in pull
  request comments; propose a new ADR if you believe one should change.
- Check the [roadmap](roadmap.md). Features behind a phase gate
  (authentication, persistence, real multi-user social) need that phase
  first. The [API reference](api-reference.md) is the contract to extend,
  not fork.
- For anything larger than a small fix, open an issue first describing
  the change, the user-visible behavior, and how it will be tested.
  Silence on an issue is not approval to build a large feature.

## Local setup

Prerequisites: Node.js 20+, .NET 8 SDK. Commands are Git Bash friendly.

```bash
# Backend
cd apps/api/Northstar.Api
dotnet run --urls http://localhost:5080

# Frontend, second terminal
cd apps/web
npm install
npm run dev
# http://localhost:5173, /api proxied to the backend
```

Or the whole stack in containers from the repository root:

```bash
docker compose up --build
# Web http://localhost:8081, API http://localhost:5080/api/v1/health
```

The frontend runs without the backend in labelled demo mode. That is
useful for UI work, but backend-affecting changes must be verified with
the API running and the header badge reading "Connected to C# API".

## Workflow

1. Branch from `main` with a descriptive name, for example
   `fix/watchlist-toggle-state` or `feat/order-history-endpoint`.
2. Make the smallest change that fully solves the problem. Prefer
   removing duplication over adding a parallel implementation; one
   source of truth per concept.
3. Add or update tests in the same change. See [Testing](testing.md).
4. Update documentation in the same change when behavior, contracts, or
   operations change, including the API reference endpoint index.
5. Run both suites and the production build locally:
   `npm test` and `npm run build` in `apps/web`;
   `dotnet test apps/api/Northstar.Api.Tests` from the root.
6. Click through the affected flow in a browser, including the demo-mode
   path if the change touches data loading or orders. Automated tests
   prove rules; your eyes prove the product.
7. Open a pull request describing what changed, why, how it was tested,
   and what was deliberately not done. Link the issue if there is one.

Nothing merges with failing tests, a broken build, or a violated rule
below. If CI is not yet active on the remote (see
[Testing](testing.md#continuous-integration)), local results pasted into
the pull request are the evidence.

## Code standards

These reflect the Czerny Systems engineering rulebook, scaled to this
repository. The rule wins over convenience, speed, or preference.

### Honesty rules (non-negotiable)

- Simulated data is labelled simulated everywhere it appears: UI badges,
  API fields (`mode`, `filled-simulated`), copy, screenshots, and docs.
- Never present demo-mode data as backend data, a proposed feature as
  shipped, or a measured number you did not measure. No invented users,
  returns, ratings, uptime, or benchmarks anywhere.
- Never fake success. If the backend rejects or is unreachable, the UI
  says so. No unearned green states.
- Original branding only. Do not copy another brokerage's name, logo,
  copy, or distinctive trade dress. Northstar is an inspired-by design
  study and stays one.

### Backend truth

- The C# API validates every mutation and defines truth for cash,
  holdings, watchlist, and fills. Client-side validation is feedback,
  never authority.
- A rule change lands in both implementations (the frontend logic and
  `SimulationStore`) and both test suites in one pull request.
- Money math on the server uses `decimal`. Shares round to six decimal
  places in fill results. Half-cent tolerance on sell-to-empty is
  deliberate; do not "fix" it without a test and a reason.
- Orders are idempotent. Any new mutating endpoint that could be retried
  (recurring executions, likes, watchlist items) follows the same
  pattern: safe to replay, same result, no double effect. See
  [ADR 0006](adr/0006-idempotent-orders.md).

### No hardcoding, no secrets

- Configuration comes from appsettings and environment variables:
  CORS origins, rate limit, Swagger toggle, API base URL. A value that
  differs between local and production is configuration, not a literal.
- No secrets in code, config files, the frontend bundle, or commit
  history. There are currently no secrets in the system; keep it that
  way. A future credential arrives through the platform secret store,
  server-side only, never with a `VITE_` prefix.
- The seeded catalog is data, defined once per side in
  `Data/SeedData.cs` and the web demo seed. Changing the catalog means
  changing both in the same pull request.
- Magic numbers get names. The per-order ceiling is
  `SimulationStore.MaxOrderUsd`; the request timeout is
  `REQUEST_TIMEOUT_MS`. Follow that pattern.

### API standards

- Routes are versioned under `/api/v1`. Breaking changes need a new
  version; additive changes (new fields, new endpoints) may land in v1.
- Errors are RFC 9457 problem details with a human-readable `detail`.
  Validation failures are `422`; unknown resources are `404`.
- New endpoints get tags and summaries for OpenAPI, tests through the
  HTTP surface including the error path, and an API reference entry.
- JSON is camelCase, matching `packages/shared` and `Dtos/Dtos.cs`. A
  contract change updates the TypeScript interface, the C# record, and
  the docs together.

### Frontend standards

- Pure logic goes in `state/logic.ts`, `utils/`, or a sibling pure
  module and gets Vitest coverage. Components render; they do not hide
  business rules.
- Network access goes through `services/api.ts` only: base URL, timeout,
  problem-details extraction, and the demo fallback decision live there.
- Design tokens, not raw values. New surfaces reuse the glass recipe.
  See the [design system](design-system.md) do/don't list.
- Accessibility is part of done: native controls, visible focus,
  programmatic state, reduced-motion coverage, contrast checked. See
  [Accessibility](accessibility.md).
- Performance budgets in [Performance](performance.md) apply. New
  runtime dependencies need a justification with measured bundle impact.

### File and comment conventions

- Every source file opens with a purpose comment stating what the file
  is for and any scope honesty that applies ("Simulated data only" is
  the recurring example). Match the existing style.
- Comment why, not what. The idempotency re-check inside the lock and
  the all-or-nothing demo fallback are commented because the reasoning
  is not obvious from the code. Keep that bar.
- Descriptive names over abbreviations. `validateOrder`,
  `SimulationStore`, `filled-simulated` say what they mean.
- Keep files focused. `App.tsx` holds views; if it grows unwieldy,
  extract view components rather than adding a framework.

## Tests required

- New pure logic: Vitest tests, including edge cases (zero, negative,
  `NaN`, empty, boundary).
- New or changed API behavior: xUnit tests through
  `WebApplicationFactory`, asserting status and body, including
  rejections.
- Bug fixes: a failing test first where the bug is in testable code,
  then the fix.
- User-visible changes: manual click-through, recorded in the pull
  request, including keyboard-only and narrow-viewport checks where
  relevant. The checklist is in [Testing](testing.md).

## Documentation standards

- Docs distinguish implemented behavior from roadmap plans and out-of-
  scope items, and keep that distinction accurate in the same change
  that alters reality.
- Examples use seeded simulated values and say they are simulated.
- Numbers carry their method or do not appear.
- The company website is written exactly as
  <https://www.czernysystems.com> everywhere.
- Significant decisions get an ADR in `docs/adr/` with context,
  decision, and consequences, numbered in sequence.

## Review expectations

Reviewers check, in order: honesty of states and claims, correctness of
money and order rules, tests, accessibility, then style. Expect
questions about duplication: if logic exists twice, the review will ask
why, and "the demo mode needs its own catalog" is the standing example
of an acceptable answer with a maintenance rule attached.

Authors: respond to every comment, keep the diff focused, and do not
force-push over a review in progress without saying so. Maintainers:
merge only when tests pass, docs match reality, and the change respects
the scope boundary. When in doubt, the smaller honest change wins.

## License

MIT, as stated in the repository `LICENSE`. By contributing, you agree
your contribution is licensed under the same terms.
