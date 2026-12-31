# Security

Northstar Invest is a simulation. That single fact shapes its entire
security posture: there is no money to steal, no identity to verify, no
market data to license, and no secret in the system. The risks that remain
are the ordinary risks of putting any web app on the internet, plus one
risk specific to this product: a visitor mistaking simulated state for
real state. This document covers both, and states plainly what would have
to exist before real money could ever be involved. The short answer to
that last part is: a different, licensed product. See the licensing gate
in the [roadmap](roadmap.md).

## Threat model for a simulation

Assets worth protecting, in order:

1. **Visitor trust.** Nobody should leave believing they traded, invested,
   or earned anything real. This is protected by labelling, not by
   cryptography: simulated badges, `mode: "simulated"`,
   `filled-simulated` order status, fictional company names, and copy
   that says no real money moves.
2. **The host.** A public demo should not become someone else's compute,
   spam relay, or foothold. Protected by rate limiting, a non-root
   container, no secrets to leak, and a tiny dependency surface.
3. **The shared practice portfolio.** All visitors share one portfolio.
   Anyone can spend its simulated cash or sell its holdings. That is a
   known, accepted property of the current design, mitigated by restart
   reseeding. It is also why this system must not be presented as a
   personal account product.
4. **Visitor browsers.** The app should not be usable to attack its own
   visitors: no third-party scripts, no user-generated HTML, framing
   denied, content sniffing disabled.

Explicitly not in the model, because they do not exist here: account
takeover, payment fraud, insider trading, market manipulation, custody of
assets, and regulatory reporting. If a future change introduces any of
those surfaces, this document must be rewritten before the change ships,
not after.

## What is implemented

### No secrets, anywhere

There are no API keys, passwords, tokens, connection strings, or signing
keys in the repository, the containers, or the configuration. The system
needs none: it talks to no third-party service. Configuration is limited
to origins, ports, a rate limit, and a Swagger toggle. The rule for
contributors is absolute: secrets never enter the repo, the frontend
bundle, or chat logs. If a future integration needs a credential, it
arrives through the deployment platform's secret store as an environment
variable, is read server-side only, and never gets a `VITE_` prefix,
because everything `VITE_*` ships to browsers.

### Backend defines truth

Order validation lives in `SimulationStore.PlaceOrder` and runs on every
request regardless of what the client claims: known symbol, side is buy
or sell, amount positive, amount within the $100,000 simulated per-order
ceiling, buys within simulated cash, sells within held value. Client-side
validation in the frontend logic is a courtesy for fast feedback. A hand-crafted
request with curl gets the same rules as the UI, which the xUnit suite
verifies through the HTTP surface.

Money math uses C# `decimal`, so simulated balances do not accumulate
binary floating-point error. Mutations are serialized under a lock, and
idempotency is checked inside that lock, so concurrent retries cannot
double-fill. See [ADR 0006](adr/0006-idempotent-orders.md).

### Error handling without leakage

Errors are RFC 9457 problem details. Validation errors explain the rule
that was broken ("Amount exceeds available simulated cash.") because the
rules are public product behavior. Unhandled exceptions return a generic
problem response through `UseExceptionHandler`; stack traces and internals
are not sent to clients. Keep it that way: never put exception messages,
file paths, or configuration values in a `detail` field.

### Security headers

Every API response and every nginx-served page carries:

| Header | Value | Purpose |
| --- | --- | --- |
| `X-Content-Type-Options` | `nosniff` | Browsers must honor declared content types |
| `X-Frame-Options` | `DENY` | The app cannot be framed; no clickjacking surface |
| `Referrer-Policy` | `no-referrer` | No referrer leakage to outbound links |

Not present, and worth adding at the TLS-terminating proxy when you
deploy: `Strict-Transport-Security`, and a `Content-Security-Policy`.
The app loads no third-party resources, so a strict CSP
(`default-src 'self'` with the API origin allowed in `connect-src` when
it differs) is practical. It is not baked into the containers because the
correct `connect-src` depends on your deployment origins; set it where
you terminate TLS, test it in report-only mode first, and record what you
shipped. Do not claim a CSP exists until the header is live.

### CORS as an allowlist

CORS origins come from configuration (`Cors:AllowedOrigins`), defaulting
to the local Vite origin. Production sets the exact frontend origin. The
policy allows any header and method from allowlisted origins, which the
JSON content type and `Idempotency-Key` header require, and it does not
allow credentials, because there are no cookies or sessions to send.

Why this matters even for a simulation: with `Access-Control-Allow-Origin:
*`, any website a visitor opens could drive the practice portfolio from
their browser and read the responses. The damage is bounded (simulated
money, shared state), but the principle is the one a real product needs,
so the demo practices it. Never widen the allowlist to `*` for
convenience; add the specific origin instead. Same-origin deployment
behind one hostname removes CORS entirely and is the recommended public
topology; see [Deployment](deployment.md).

### Rate limiting

The `/api/v1` group is limited to a fixed window, 300 requests per minute
per client by default (`RateLimit__PermitLimit`), with no queueing and a
`429` rejection. It blunts casual abuse and runaway scripts. Its limits,
stated honestly: it is per-process, so replicas multiply the effective
limit; it is keyed by the framework's default client partitioning, so
verify behavior behind your proxy (forwarded headers) before relying on
per-visitor fairness; and it is not a substitute for authentication or
abuse controls once user-generated content exists.

### Input handling

- Symbols are looked up in a fixed catalog; unknown values are `404`,
  never reflected into queries, because there are no queries.
- There is no SQL, no shell, and no file path built from user input.
  Feed posts and comments are length-capped plain text (2000 and 1000
  characters) and must be rendered escaped, never as HTML. There is no
  moderation system, which is acceptable only because the feed is a
  labelled simulation on a single shared practice account; a public
  multi-user community requires moderation and abuse controls first.
- Request bodies bind to typed records. A missing or malformed order body
  is a `422` problem response, not a crash.
- The trade amount input parses through `parseAmount` and validates
  before submit; the server re-validates regardless.

### Containers and dependencies

- The API image runs as the non-root `$APP_UID` user on the slim ASP.NET
  runtime. The web image is nginx serving static files.
- Frontend runtime dependencies are React and ReactDOM only. Backend
  packages are Swashbuckle (OpenAPI) plus test-only packages. A small
  surface is a security feature; every new dependency needs a reason.
- Keep base images and packages current. Rebuild images to pick up
  runtime patches; there is no in-place patching story.
- Swagger is off in production unless `Swagger__Enabled=true` is set on
  purpose. Publishing the contract is a choice, not a default.

### Privacy

The app collects nothing about real people: no accounts, no analytics,
no cookies, no tracking pixels, no third-party requests. The profile
email is a fictional `.example` address. Feed posts and preferences
typed into a shared demo are visible to anyone who can reach that demo
and vanish on restart; do not type anything personal into one. The only outbound link is to
<https://www.czernysystems.com>. Server logs record simulated order
activity (side, symbol, amount, order id) and rejections; behind a proxy
they will also contain client IP addresses through normal platform
logging, so treat logs as operational data with a retention limit. If
analytics or accounts are ever added, this section and a privacy policy
come first.

## Known limitations, accepted for now

| Limitation | Consequence | Mitigation today |
| --- | --- | --- |
| No authentication | Anyone reaching the API shares the one practice portfolio | Deploy as a demo; restart reseeds state; roadmap phase for auth |
| In-memory state | Restart wipes portfolio and idempotency keys | Deterministic reseed; documented everywhere |
| No persistence | Order history and all state vanish on restart; no durable audit trail | History is served from memory; persistence is a roadmap phase |
| Per-process rate limit | Replicas multiply the limit | Single-instance demo topology |
| No CSP/HSTS in containers | Depends on operator proxy | Documented operator step in deployment |
| Shared demo fallback data | Demo-mode trades are local only | Labelled as demo fills in the UI |

None of these is acceptable for real users with real assets. All of them
are acceptable for a clearly labelled simulation, which is the product
that exists.

## What real money would require

This section exists so nobody mistakes the current system for a stepping
stone that merely needs a payments integration. Real investing is a
regulated activity. Before a single real order, a product like this
would need, at minimum:

- **Licensing.** Broker-dealer registration or a partnership with a
  licensed broker-dealer that carries the regulatory obligations, plus
  state registrations where required. This is a legal process measured
  in months and significant cost, not a feature flag.
- **Identity verification.** KYC and AML programs: identity proofing,
  sanctions and watchlist screening, ongoing monitoring, and the secure
  handling of government identifiers that comes with them.
- **Market data licensing.** Real prices are licensed content with
  exchange agreements, redistribution rules, and fees. Scraping or
  reusing a consumer feed is not an option.
- **Money movement and custody.** Banking partners, ACH handling,
  clearing, settlement, custody of securities, SIPC considerations
  through the carrying broker, and reconciliation.
- **Security program.** Authentication with MFA, per-user isolation,
  encryption in transit and at rest, key management, audit logging,
  vulnerability management, penetration testing, incident response, and
  regulatory examinations.
- **Consumer protection.** Disclosures, suitability and best-interest
  obligations where applicable, complaint handling, tax reporting,
  statements and confirmations, and records retention.

Northstar Invest implements none of that and claims none of that. Its
contribution is the practice layer: interface, order flow, idempotency,
validation, and honest state. If Czerny Systems ever builds toward real
investing, it starts at the licensing gate in the
[roadmap](roadmap.md), with counsel, not with code.

## Reporting a security issue

If you find a vulnerability in this repository, please report it
privately to Czerny Systems through <https://www.czernysystems.com>
rather than opening a public issue with exploit details. Include the
affected component, reproduction steps, and impact. Simulated-portfolio
tampering through the documented API is known behavior, not a
vulnerability; escaping the simulation, affecting the host, or affecting
other visitors' browsers is.
