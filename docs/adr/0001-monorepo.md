# ADR 0001: One monorepo for web, API, and shared contracts

Status: Accepted

## Context

Northstar Invest consists of a React frontend (`apps/web`), a C# ASP.NET
Core backend (`apps/api`), and the contract between them
(`packages/shared`). The three change together constantly: adding a field
to an order means touching the TypeScript interface, the C# record, the
client, the store, both test suites, and the API reference. The project
is built by a small team as a design and engineering study, deployed as
two containers, and read by people evaluating the whole system, not one
layer of it.

The alternatives were separate repositories per app, or a single
repository with no internal structure. Separate repositories would turn
every contract change into a multi-repo coordination exercise with
version skew between the contract package and its consumers, for no
benefit at this scale: there is one product, one release rhythm, and one
audience. An unstructured single repository would blur the boundary
between frontend, backend, and shared code that the architecture depends
on.

## Decision

Keep everything in one repository with explicit internal boundaries:

```text
apps/web          React + Vite + TypeScript frontend
apps/api          C# ASP.NET Core backend and its tests
packages/shared   TypeScript contracts mirrored by the C# records
docs              Documentation, ADRs, screenshots, demo
```

Root-level files coordinate the whole: `docker-compose.yml` runs both
containers, `.github/workflows/ci.yml` tests both sides, and the root
`package.json` carries convenience scripts. Each app keeps its own build
system, Dockerfile, and test suite; the monorepo is an organizational
boundary, not a merged build. The web Dockerfile receives
`packages/shared/src` as an additional Docker build context so the
contract is available at image build time without copying it into the
app.

## Consequences

Positive:

- A contract change is one reviewable diff across interface, record,
  implementations, tests, and docs. Reviewers see the whole change.
- One clone, one README, one issue tracker, one history. Evaluating the
  system means reading one repository.
- CI tests the frontend and backend that actually ship together.
- Refactors that cross the stack boundary are mechanical instead of
  diplomatic.

Negative and accepted:

- The repository mixes Node and .NET toolchains; contributors need both
  installed to run everything, and CI installs both.
- Docker builds need the shared-context wiring described above; building
  the web image outside Compose requires passing that context
  explicitly.
- A future mobile app joins the same repository and increases its size.
  That is planned (see the roadmap) and the shared contracts are the
  reason it works.
- There is no independent versioning or release cadence per app. If the
  API ever served external consumers on their own schedule, extracting
  it would need revisiting. The versioned `/api/v1` contract is the
  seam that would make that possible.

## Alternatives considered

- **Separate repositories.** Rejected: coordination cost with no
  compensating benefit for one product and one team.
- **Contract generated from OpenAPI.** Deferred: hand-mirrored
  TypeScript interfaces and C# records are small (five types) and
  reviewed together. Code generation becomes attractive if the contract
  grows further; that change would
  get its own ADR.
- **Nx, Turborepo, or similar monorepo tooling.** Rejected for now:
  two apps and one package do not need a task graph. Root npm scripts
  and per-app commands are enough, and fewer tools means fewer moving
  parts for readers.
