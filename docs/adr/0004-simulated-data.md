# ADR 0004: Simulated data only, with honest labelling everywhere

Status: Accepted

## Context

Northstar Invest looks like a modern investing app. That resemblance is
the point of the design study, and it is also the central risk: a
visitor, a screenshot viewer, or a future contributor could mistake it
for a real brokerage, real prices, or real returns. Real investing is a
regulated activity requiring broker-dealer licensing or a licensed
partner, KYC/AML identity verification, and market-data licenses. This
project has none of those and seeks none of those.

At the same time, the engineering value of the project depends on
realism where it is safe: real validation, real idempotency, real API
contracts, real deployment shape. The question this ADR answers is
where realism stops and simulation begins, and how that boundary is
enforced so it cannot erode quietly.

## Decision

All market and account data is sample data and simulated, and the
simulation is labelled at every surface where a person or a program
could misread it:

- Companies are invented (Nova Semiconductor, Atlas Cloud Systems,
  Comet Coin, and peers) and their descriptions say they are sample data.
- Prices come from a deterministic simulated walk, seeded identically
  in the backend and in demo mode. No real market data is fetched,
  scraped, or approximated from a real feed.
- The header always carries a "Simulated practice · no real money"
  badge and a source badge ("Connected to C# API" or "Demo data (API
  offline)"). Demo fills are labelled demo fills.
- The API reports `mode: "simulated"` on health and
  `status: "filled-simulated"` on every fill. Order ids are prefixed
  `sim-`.
- Copy states the boundary in the trade review step ("No real money
  moves"), the profile ("simulated funds only"), the footer ("Not
  financial advice. No real trading."), and the README disclaimer.
- No invented social proof anywhere: no user counts, returns, ratings,
  testimonials, or engagement metrics, in the product, the docs, or
  marketing material.
- Simulated labelling is not a user preference and cannot be disabled.
  The preferences endpoint deliberately has no such toggle.
- The brand is original. Northstar Invest is inspired by the design
  language of modern investing apps such as Public and is not
  affiliated with, endorsed by, or copied from any of them.

## Consequences

Positive:

- The project can be built, deployed, screenshotted, and taught with
  in public without licensing, identity data, or market-data
  agreements.
- Deterministic data makes tests, demos, and documentation examples
  stable and reproducible.
- The honesty rules double as product quality rules: provenance badges,
  labelled fallbacks, and no fake success are good engineering in any
  product.
- Contributors have a bright line. If a change would make simulated
  state look real, it does not merge.

Negative and accepted:

- Prices do not move during a session, which limits realism for
  alerts and recurring investments until the simulated tick phase.
  Those features are sequenced after ticks in the roadmap rather than
  faked against static prices.
- The catalog is small and sample, so discovery and search cannot
  be evaluated at real-market scale.
- Labelling occupies UI space a real product would spend elsewhere.
  That cost is the price of the study being publishable, and it is
  paid gladly.
- Anyone wanting real investing must go elsewhere. The FAQ says so
  plainly instead of implying a waitlist or a coming launch.

## Alternatives considered

- **Real delayed market data with simulated orders.** Rejected: real
  prices are licensed content, and mixing real quotes with fake fills
  teaches wrong lessons about execution while creating the exact
  misreading risk this ADR exists to prevent.
- **Paper trading against a broker sandbox.** Rejected: it introduces
  credentials, third-party terms, and an implied path to real trading
  that the project does not offer.
- **Simulation without prominent labelling, disclaimer in fine
  print.** Rejected: fine print is where honesty goes to die. The
  badge is in the header because that is where the numbers are.
- **Building toward real trading as a roadmap phase.** Rejected as a
  framing. Real trading sits behind a licensing gate in the roadmap,
  described as a different product, so no contributor mistakes it for
  the next feature.
