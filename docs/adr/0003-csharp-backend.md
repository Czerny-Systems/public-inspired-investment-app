# ADR 0003: C# ASP.NET Core minimal API for the backend

Status: Accepted

## Context

The backend owns the rules that must never be wrong: order validation,
cash and holdings truth, watchlist state, and idempotent fills. It needs
exact money arithmetic, a typed contract, production middleware
(CORS, rate limiting, health checks, structured errors, OpenAPI), and a
test story that exercises the real HTTP surface. It is also a deliberate
practice goal: Czerny Systems builds across stacks, and this project
pairs a TypeScript frontend with a .NET backend on purpose, including
the contract discipline that boundary requires.

The workload itself is tiny: ten simulated assets, one practice
portfolio, in-memory state. Almost any stack could serve it. The choice
is therefore about correctness properties and engineering practice, not
throughput, and no throughput claims are made for it.

## Decision

Implement the backend as an ASP.NET Core minimal API on .NET 8:

- Versioned routes under `/api/v1`, mapped as a route group with the
  rate-limiting policy applied to the group.
- Contract types as C# records in `Dtos/Dtos.cs`, mirroring the TypeScript
  interfaces in `packages/shared`. JSON is camelCase under the
  framework's web defaults.
- `SimulationStore` as a singleton owning the seeded catalog, cash,
  holdings, watchlist, and idempotency map. Mutations are serialized
  under a lock; money math uses `decimal`.
- Production middleware from the framework: problem-details errors
  (RFC 9457), configuration-driven CORS, fixed-window rate limiting,
  health checks, security headers, structured logging, and
  Swashbuckle OpenAPI gated to Development or explicit configuration.
- xUnit integration tests through `WebApplicationFactory<Program>`,
  booting the real pipeline in-process. `Program.cs` exposes a partial
  `Program` class for the test factory.
- Multi-stage Docker image: SDK build, slim ASP.NET runtime, non-root
  user, configuration through environment variables.

## Consequences

Positive:

- `decimal` arithmetic means simulated balances are exact to the cent,
  with share rounding defined in one place.
- Strong typing across the contract: a renamed field or wrong type is
  a compile error on the server and, through the mirrored interface, on
  the client.
- The middleware the product needs is framework-supported and
  configuration-driven. CORS origins, the rate limit, and the Swagger
  toggle are settings, not code.
- Minimal APIs keep the whole route surface readable in one file,
  which suits a teaching-grade codebase. Tags and summaries feed the
  OpenAPI document without attributes scattered across controllers.
- The test factory exercises routing, middleware, JSON, and store
  together, so the idempotency and validation tests prove the behavior
  clients actually see.

Negative and accepted:

- Two toolchains in one repository (Node and .NET). Contributors and
  CI install both. Accepted in ADR 0001.
- The contract is hand-mirrored between C# and TypeScript. Five types
  make that cheap today; further growth would make code
  generation worth an ADR of its own.
- Minimal APIs in one `Program.cs` will need organizing into endpoint
  modules as the surface grows. That is a refactor, not a rewrite, and
  the route-group structure anticipates it.
- In-memory state is a deliberate scope choice recorded in the
  architecture document, not a limitation of the stack. PostgreSQL
  behind the same store shape is Phase 1 of the roadmap.

## Alternatives considered

- **Node/TypeScript backend.** Would share types directly with the
  frontend and simplify the toolchain. Rejected because practicing a
  second production stack across a real contract boundary is a project
  goal, and `decimal` money math plus framework middleware are stronger
  defaults here than assembling equivalents in Node.
- **ASP.NET Core controllers instead of minimal APIs.** Rejected for
  now: controllers add ceremony this surface does not need. If the API
  grows filters, versioning attributes, or complex binding, controllers
  or endpoint modules can be adopted incrementally.
- **A BaaS or serverless functions.** Rejected: order validation and
  idempotency are exactly the logic this project exists to own and
  test, and a long-running container keeps deployment identical across
  local, Compose, and hosted environments.
