# Performance

Northstar Invest is a small app with a deliberately small footprint: one
React bundle, one stylesheet, no chart library, no CSS framework, no web
fonts, no third-party requests. This document describes the approach, the
budgets that keep it that way, and how to measure. It does not publish
benchmark scores, load times, or user metrics, because none have been
measured under controlled conditions. The only numbers below are artifact
sizes measured from a specific build, with the method stated, so anyone
can reproduce or refute them.

## Current shape

### Frontend

- **One JavaScript bundle, one CSS file.** Vite builds `apps/web` into a
  hashed JS asset and a hashed CSS asset, plus `index.html` and
  `favicon.svg`. There is no code splitting because there is one route
  and a handful of views; splitting would add requests without removing bytes
  from the first load that matters.
- **Runtime dependencies: React and ReactDOM.** Everything else
  (TypeScript, Vite, Vitest) is build-time only. Charts are hand-drawn
  inline SVG from the `history` array. Search, allocation, and order
  math are plain functions in the logic and utils modules.
- **No web fonts.** The font stack names Inter first and falls back to
  system fonts. No font files are downloaded, so there is no font swap
  or layout shift from typography.
- **No images in the app.** Avatars are CSS gradients with initials;
  icons are text glyphs. Screenshots and the demo live in `docs/` for
  the README, not in the bundle.
- **Three API calls on load**, in parallel (`assets`, `portfolio`,
  `watchlist`), each with an 8 second timeout. The catalog payload
  includes 90 history points per asset for seventeen assets, which is small
  and lets every chart render without further requests.
- **Rendering cost** is dominated by backdrop blur. Glass surfaces use
  `blur(22px) saturate(160%)`, and the sticky topbar blurs content
  scrolling beneath it. On low-end devices this is the most likely
  source of scroll jank. The mitigations in place: blur is applied to a
  bounded set of surfaces (cards, bars, inputs), rows inside cards do
  not blur, buttons use a lighter blur, and there are no scroll-driven
  animations competing for the compositor.

Measured artifact sizes from the `dist` build present in the repository
working tree on 2026-12-31 (uncompressed file sizes; gzip sizes from
`gzip -c` on the same files). Rebuild and re-measure before quoting
these anywhere; they describe that build, not a guarantee.

| Artifact | Bytes | Gzip bytes |
| --- | ---: | ---: |
| JavaScript bundle | 247,950 | 76,340 |
| CSS bundle | 16,340 | 4,430 |
| `index.html` | 1,343 | not measured |
| `favicon.svg` | 209 | not measured |

Reproduce with:

```bash
cd apps/web
npm ci
npm run build
ls -l dist dist/assets
gzip -c dist/assets/*.js | wc -c
gzip -c dist/assets/*.css | wc -c
```

### Caching

`nginx.conf` serves hashed `/assets/` files with
`Cache-Control: public, immutable` and a one-year expiry, which is safe
because Vite fingerprints filenames. `index.html` is served through the
SPA fallback without long-lived caching, so a new deploy is picked up on
next load while its hashed assets may already be cached. If you deploy
to a static host or CDN instead, replicate that split: immutable hashed
assets, short-lived HTML. See [Deployment](deployment.md).

### Backend

- ASP.NET Core minimal APIs with a singleton in-memory store. Reads are
  list lookups over seventeen assets; writes take a lock. There is no database
  round trip, no serialization of large payloads, and no per-request
  allocation worth discussing at this scale.
- The rate limiter (300 requests per minute per client by default) is
  also a performance guardrail for a public demo: it bounds the load a
  single client can generate.
- Logging is Information level in development configuration and Warning
  in production configuration, so a deployed API is not writing a log
  line per order by default. Order fills and rejections are the only
  application log events.
- The container runs the slim ASP.NET runtime as a non-root user.
  Startup is the framework's normal cold start; there is no warm-up
  work, migration, or seed job beyond constructing the catalog.

No throughput, latency, or concurrency numbers are claimed for the API.
None have been measured, and at seventeen assets in memory they would describe
the test harness more than the product. If a future phase adds
persistence or real-time ticks, measure then, with the method recorded.

## Budgets

Budgets are guardrails for review, not marketing claims. A pull request
that breaks one needs either a smaller implementation or a budget change
argued in the open.

| Budget | Limit | Why |
| --- | --- | --- |
| JS bundle, gzip | 90 KB | Keeps first load fast on modest phones and networks; current build is about 76 KB by the measurement above, after the full feature expansion |
| CSS bundle, gzip | 10 KB | One hand-written stylesheet; growth means a design decision |
| Runtime dependencies | React, ReactDOM | Every addition must justify its bytes and its maintenance |
| Third-party requests | 0 | No trackers, fonts, or CDN scripts; privacy and speed in one rule |
| API calls on initial load | 3, parallel | Assets, portfolio, watchlist; nothing waterfalls |
| Images in the app bundle | 0 | CSS and SVG only, until a real need appears |

The honest way to use these: measure the build in the pull request,
compare with the budget, and state the delta. "It felt fast on my
machine" is not a measurement.

## Rendering approach

- State is a single `AppState` object plus view state in `App.tsx`.
  Derived values (portfolio total) use `useMemo`; the catalog is ten
  items, so list rendering needs no virtualization. If the catalog or
  feed grows to hundreds of rows, virtualize then, with a measurement
  showing the need.
- Sparklines and the detail chart compute polyline points from history
  arrays at render. Forty points per chart is trivial arithmetic; no
  memoization is warranted yet.
- Navigation swaps views by state, not by route loading, so view changes
  are instant and fetch nothing. Deep links restore view state from the
  query string on load.
- The loading skeleton renders immediately while the three initial
  requests resolve, so first paint does not wait on the API. If the API
  is down, the 8 second timeout bounds the wait before demo mode; a
  refused connection fails far faster than the timeout in practice, but
  the timeout is the guarantee.

## Known performance risks

- **Backdrop blur on low-end Android devices.** Many large blurred
  surfaces plus a sticky blurred topbar can drop scroll frame rates.
  Test on a real low-end device before adding more glass layers. If
  jank appears, the first lever is reducing blur radius or the number
  of simultaneously blurred surfaces, not removing the design language.
- **`background-attachment: fixed`** with layered radial gradients can
  repaint expensively on some mobile browsers. It is currently one
  body background; keep it that way.
- **Catalog growth.** Shipping full price history for every asset in one
  response is right at seventeen assets and wrong at ten thousand.
  Paginate or trim history before the payload becomes the problem.
- **Demo fallback timeout.** A hanging API (accepting connections,
  never answering) leaves the skeleton up for up to 8 seconds. That is
  the documented trade-off for not flashing demo data during a slow
  load. Shortening it is a product decision, not a tuning detail.

## How to measure properly

When a performance claim is needed, produce it like this:

1. Build production artifacts (`npm run build`, Release API) and record
   commit, build sizes, and environment.
2. For the frontend, run Lighthouse or WebPageTest against the deployed
   build on a named device profile and network profile, several runs,
   reporting the median and the spread, not the best run.
3. For the API, use a load tool against a named instance size, with the
   rate limiter raised deliberately and that fact recorded, and report
   latency percentiles with the request mix.
4. Put the method next to the number wherever the number appears.
   Numbers without methods get deleted in review.

Until that work is done, the correct performance statement for Northstar
Invest is the one in this document: small bundle, no third-party weight,
three parallel API calls, in-memory backend, measured artifact sizes
above, and no invented benchmarks.
