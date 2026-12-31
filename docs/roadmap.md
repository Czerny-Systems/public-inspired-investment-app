# Roadmap

Northstar Invest grows in phases, each of which keeps the product honest
and shippable. The sequence is deliberate: identity and persistence
before social features, simulated price movement before alerts, and a
hard licensing gate before anything resembling real trading. Nothing on
this roadmap is a promise of dates. A phase starts when the previous
phase is verified working, not when a calendar says so.

Current state, for orientation: React frontend with home, portfolio,
discover, watchlist, community, learn, recurring, alerts, orders, and
profile views plus a two-step simulated trade flow; C# API covering
assets and history, search, portfolio and holdings, named watchlists,
idempotent orders with history, recurring plans with evaluate, price
alerts with evaluate, feed posts/comments/likes, learn articles and
glossary, profile preferences, and notifications. In-memory state that
resets on restart, labelled demo fallback, Docker and Compose packaging,
Vitest and xUnit suites. One shared practice account, no authentication,
no persistence, static simulated prices within a session.

## Phase 0: Hardening what exists

Small, unglamorous, first.

- Activate CI on the remote and keep it green (the workflow file exists;
  see [Testing](testing.md#continuous-integration)).
- Fill the known test gaps: per-order ceiling versus cash check,
  sell-to-empty and average-cost on the backend, watchlist idempotency
  errors, rate limiting and CORS behavior, `api.ts` fallback and timeout
  tests on the frontend.
- Re-fetch the portfolio from the API after a fill instead of applying
  the order to the local copy, so the UI always renders backend truth.
- Accessibility fixes from the known-gaps list: chart text summary,
  focus management on view change, live announcements for search counts,
  forced-colors testing.
- Operator polish: CSP and HSTS guidance verified against a real
  deployment, dependency update routine.

Exit criteria: both suites green in CI, manual QA checklist passing,
docs matching reality.

## Phase 1: Persistence

Replace the in-memory store with PostgreSQL behind the same shape.

- Schema for assets (or keep the seeded catalog in code and persist only
  user state), portfolio, holdings, watchlist, orders, and idempotency
  keys, with migrations checked into the repository.
- Idempotency keys gain a retention policy (for example 24 hours)
  instead of living for the process lifetime, recorded in an ADR update.
- Order history (`GET /api/v1/orders`, already served from memory)
  becomes durable, with cursor pagination once history can grow.
- Backups and a restore drill become part of deployment, and the
  deployment document is rewritten to match.

Validation and idempotency rules do not change in this phase. If they
appear to need changing, that is a separate decision with its own ADR.

Exit criteria: restart the API and the practice portfolio, watchlist,
and order history are exactly where you left them.

## Phase 2: Authentication and per-user portfolios

The phase that turns a shared demo into a product shape. Still
simulated money; now with owners.

- Sign-up, sign-in, session management, and password reset through a
  proven identity approach. No hand-rolled password storage.
- Every portfolio, watchlist, and order is scoped to its user. The API
  derives identity from the session, never from a client-supplied id.
- Profile and preferences (already served for the practice account)
  become per-user, with simulated labelling explicitly not a preference.
- Privacy policy, terms, account deletion, and data export exist before
  the first real account does.
- Rate limiting and abuse controls are revisited with identity in hand.

Exit criteria: two users cannot see or affect each other's practice
portfolios, proven by tests, and account deletion actually deletes.

## Phase 3: A living simulated market

Prices that move, still fictional, still labelled.

- A simulated tick engine advances prices on a schedule using the same
  deterministic-walk spirit, seeded per asset, so behavior is
  reproducible in tests. Every surface keeps its simulated labelling;
  a moving price must never read as a real quote.
- Price alerts and recurring plans already exist with evaluate
  endpoints acting as the scheduler tick. This phase makes them live:
  ticks drive alert evaluation and recurring execution automatically,
  executions remain ordinary idempotent orders, and notifications fire
  from real simulated movement instead of manual evaluation.
- Goal buckets for practice saving targets, as portfolio organization,
  not as financial products.

Exit criteria: a user can set an alert, watch simulated prices move, get
notified, and audit exactly which simulated ticks fired it.

## Phase 4: Learn and social, carefully

Education first, community only with moderation.

- Learn articles and glossary already ship as seeded content. This
  phase adds editorial process: versioned content review, no simulated
  return presented as an expected real return, not-financial-advice
  framing throughout.
- The simulated feed (labelled seed members plus practice-account
  posts, likes, comments) may become a real multi-user community only
  with authentication (Phase 2), reporting, moderation tooling, and
  abuse controls already in place. No follower counts or engagement
  metrics presented as real.

Exit criteria: a new user can learn, post, and be moderated, and nothing
on screen implies a real community larger than the one that exists.

## Phase 5: Mobile

- A mobile app in the same monorepo sharing `packages/shared`
  contracts and the same `/api/v1` backend, following the black liquid
  glass design system adapted to native conventions.
- The API contract does not fork for mobile. If mobile needs something
  the web does not, it is added to the versioned API for both.

Exit criteria: the same practice account, portfolio, and watchlist on
web and mobile, with identical simulated labelling.

## The licensing gate

Everything above is simulated. Real trading is not Phase 6. It is a
different product behind a gate that engineering alone cannot open:

- Broker-dealer licensing or a licensed carrying partner, with the
  regulatory obligations that follow.
- KYC/AML identity verification and ongoing monitoring.
- Market-data licenses from exchanges and vendors.
- Banking, clearing, settlement, and custody arrangements.
- A security and compliance program: MFA, encryption, audit logging,
  penetration testing, examinations, disclosures, tax reporting,
  records retention.

Northstar Invest does not hold, and this roadmap does not schedule, any
of that. The practice layer built here (interface, order flow,
idempotency, validation, honest state) is the contribution. If Czerny
Systems ever pursues real investing, it begins with counsel and
licensing strategy, and the simulated product remains clearly separate
from any real-money product. No configuration flag, environment
variable, or "production mode" in this repository crosses that gate,
and contributions that blur it will not be merged.

Explicitly out of scope at every phase: real orders, real money
movement, real market data, personalized financial advice, margin,
options, and crypto custody. The simulated COIN asset is a fictional
practice instrument, not a step toward holding real crypto.

## How the roadmap changes

Phases are reordered only with a recorded reason. A feature that jumps
its gate (social before auth, alerts before ticks, anything real before
licensing) needs an ADR explaining why the gate no longer applies. When
a phase ships, this document and the API reference status table are
updated in the same change, so the roadmap always describes the product
that exists plus the work that is genuinely next.
