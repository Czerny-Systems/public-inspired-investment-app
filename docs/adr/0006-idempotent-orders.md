# ADR 0006: Idempotent simulated orders

Status: Accepted

## Context

Placing an order is the one action in Northstar Invest that changes
money-shaped state. Even though the money is simulated, the failure
modes are the real ones: a double-tap on Confirm, a browser retry, a
connection that drops after the server filled but before the response
arrived, a user who taps again because nothing seemed to happen. In a
real brokerage each of those can double a position. In a practice app
they teach exactly the wrong lesson about how order systems behave,
and they corrupt the deterministic state that demos and tests rely on.

The project also exists to practice production patterns. Idempotency is
the canonical answer to safe retries for non-idempotent operations, and
it is cheap to implement correctly at this scale. There was no reason
to simulate the order flow without simulating its most important
safety property.

## Decision

`POST /api/v1/orders` is idempotent, keyed by a client-supplied
idempotency key:

- The client generates one key per intended order before the first
  attempt. The web app uses `crypto.randomUUID()` at confirm time and
  sends it as the `Idempotency-Key` header, with the body's
  `idempotencyKey` field as a fallback for other clients. The header
  wins when both are present.
- If no key is supplied, the server generates one. That request fills
  normally but cannot be safely retried, so real clients must always
  send their own key. This is documented in the API reference rather
  than enforced with an error, keeping casual curl exploration simple.
- The store checks the key before validation and again inside the
  mutation lock. A replay returns the original `OrderResult` with the
  same `orderId` and does not fill again, even if the replayed body
  differs. The key identifies the intended order; reusing a key for a
  different intended order is a client bug, and the original result is
  still what comes back.
- Only successful fills are recorded by key. A rejected order (422)
  does not consume its key, so correcting the amount and retrying with
  the same key is evaluated fresh.
- Keys live in a `ConcurrentDictionary` for the life of the process
  and are forgotten on restart, along with all other simulated state.
  When persistence lands, keys gain a retention policy recorded as an
  update to this ADR.
- The same pattern is the house style for future retryable mutations:
  watchlist add/remove are already idempotent by construction, likes toggle safely, and recurring executions run through the same
  order service so a scheduler retry cannot double-buy.

## Consequences

Positive:

- Retries are safe at every layer: double-tap, browser retry, proxy
  retry, and manual resubmission all converge on one fill and one
  receipt.
- The concurrency story is simple and provable: check, lock, re-check,
  fill, record. The xUnit suite proves fill-once through the real HTTP
  surface.
- Clients get a stable receipt (`orderId`, shares, price,
  `filled-simulated`) they can display and refer to, which the trade
  flow does in its confirmation notice.
- The pattern transfers directly to the recurring, alerts, and social
  endpoints, so the API has one retry story instead of several.

Negative and accepted:

- A client that reuses a key for a genuinely different order gets the
  first order's result and no second fill. That is the standard
  idempotency contract, and it is documented where client authors will
  read it.
- Keys accumulate for the process lifetime. At demo scale that is
  negligible; persistence brings a retention policy and cleanup.
- Idempotency here covers exactly one endpoint. It does not make the
  whole API transactional, and it does not survive a restart. Both
  limits are stated in the API reference and security document rather
  than implied away.
- The frontend generates the key at confirm time. If a future flow
  retries automatically, it must reuse the same key across attempts;
  generating a fresh key per attempt would silently defeat the
  guarantee. That rule belongs in code review for any retry logic.

## Alternatives considered

- **No idempotency; rely on disabling the button while submitting.**
  Rejected: the UI already disables during submit, and it does not
  cover network retries, dropped responses, or non-browser clients.
  Client-side politeness is not a correctness property.
- **Server-generated order ids with client polling for status.**
  Rejected as heavier than needed: it introduces pending states and a
  status endpoint to solve a problem the key solves in one request.
  Order history, when it ships, complements idempotency rather than
  replacing it.
- **Deduplication by request content hash.** Rejected: two legitimate
  identical orders ($25 of MKTX, twice, on purpose) must both fill.
  Intent is identified by the key, not by the payload.
- **Rejecting replays with 409 Conflict.** Rejected: a retry after a
  dropped response needs the original result, not an error. Returning
  the receipt is what makes the retry safe and useful.
