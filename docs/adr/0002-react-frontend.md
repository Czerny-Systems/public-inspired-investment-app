# ADR 0002: React, Vite, and TypeScript for the frontend

Status: Accepted

## Context

The frontend is a single-page app with home, portfolio, discover,
watchlist, community, learn, recurring, alerts, orders, and profile
views, an asset detail page, and a two-step
simulated trade flow. It needs fast local iteration, a typed contract
with the C# API, accessible native controls, a small bundle, and a
design system (black liquid glass) that is mostly hand-crafted CSS. It
is also a skill-building project: the frontend stack should be one worth
practicing to production standard.

Constraints from the product: no third-party requests, no web fonts, no
chart library requirement (two chart types, both simple polylines), no
router requirement (five flat views, deep-linkable by query string), and
honest loading, empty, error, and demo states everywhere.

## Decision

Build the frontend with React 18, Vite 5, and TypeScript 5, structured
so the testable logic does not depend on React:

- `App.tsx` holds views and the trade flow.
- Pure logic modules hold money and portfolio math, order validation,
  search, and formatting. No React, no fetch, no DOM. Vitest tests it
  directly.
- `api.ts` is the only network module: typed `/api/v1` client, 8 second
  timeout, problem-details error extraction, all-or-nothing demo
  fallback.
- The data seed holds the deterministic demo catalog.
- The styles layer is the entire design system: tokens, glass recipe,
  components, responsive and reduced-motion rules. No CSS framework.
- Charts are inline SVG computed from price history. Navigation is
  component state mirrored into the query string (`?view=`, `?asset=`)
  with `popstate` handling, so every view is deep-linkable without a
  router.
- Runtime dependencies are React and ReactDOM only. The production
  build is `tsc -b && vite build`, so type errors fail the build.

## Consequences

Positive:

- The typed contract in `packages/shared` is checked at compile time on
  every use. Renaming an API field breaks the build, not the user.
- Vite's dev server proxies `/api` to the C# backend, so local
  development is same-origin and CORS-free, matching the recommended
  production topology.
- Pure logic modules give fast, mock-free unit tests for the money
  math and validation rules that must never be wrong.
- The bundle stays small (measured sizes and budgets are in the
  performance document) because nothing heavy was invited in.
- Hand-written CSS keeps the glass recipe exact and auditable in one
  file.

Negative and accepted:

- No server-side rendering. First paint waits for the bundle, mitigated
  by a loading skeleton and a small bundle. SEO needs are minimal for
  an app shell; meta and Open Graph tags are in `index.html`.
- Hand-rolled navigation will need a router if views nest or grow
  route-level data loading. Five flat views do not justify one yet.
- Hand-drawn charts mean hand-owned chart accessibility. The detail
  chart carries a label and adjacent text data; a data-table
  alternative is a known gap in the accessibility document.
- React state in one `AppState` object is simple and sufficient now;
  per-user data, notifications, and a social feed would justify a more
  structured data layer, decided when those phases arrive.

## Alternatives considered

- **Next.js or another meta-framework.** Rejected: SSR, routing, and
  server components solve problems this app does not have, and would
  blur the clean split between the static frontend and the C# API that
  the project exists to practice.
- **Vue or Svelte.** Both capable. React was chosen for ecosystem depth
  and because practicing it to production standard is a project goal.
  Nothing in the architecture depends on React-specific behavior beyond
  the component layer.
- **A component library or CSS framework.** Rejected: the black liquid
  glass identity is the product's face. Framework defaults would fight
  it, and the custom system fits in one stylesheet.
- **A charting library.** Rejected: two polyline charts do not justify
  the bundle weight or the accessibility work of bending a library to
  the design. Revisit if interactive charts with tooltips and ranges
  are designed.
