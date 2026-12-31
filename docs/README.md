# Northstar Invest documentation

Northstar Invest is an original, simulated investing practice app by
[Czerny Systems](https://www.czernysystems.com). It is a design and
engineering study inspired by the clean design language of modern investing
apps. It is **not a brokerage**, is not affiliated with or endorsed by Public
or any other brokerage, holds no real money, places no real orders, and is
not financial advice. Every company, price, holding, and return in the
product is fictional simulated data.

Repository: <https://github.com/Czerny-Systems/public-inspired-investment-app>

## How to read these documents

These documents separate three things that are easy to blur:

| Label | Meaning |
| --- | --- |
| **Implemented** | Present in the code in this repository today. You can run it. |
| **Roadmap** | A planned phase that is not shipped yet. It is described as future work, never as current behavior. |
| **Out of scope** | Deliberately excluded, in most cases because it would require licensing, identity verification, or a market-data agreement. See [Roadmap](roadmap.md). |

That distinction is a product rule, not a writing preference. Northstar never
presents simulated state as real state, demo data as backend data, or a
planned capability as a shipped one. The user interface follows the same
rule: when the API is unreachable it says "Demo data (API offline)" instead
of quietly substituting local data.

## Start here

| Document | What it covers | Read it when |
| --- | --- | --- |
| [Architecture](architecture.md) | System overview, diagrams, data flow, monorepo layout, key decisions | You want to understand how the pieces fit together |
| [API reference](api-reference.md) | Every implemented `/api/v1` endpoint, with examples, errors, CORS, and rate limiting | You are integrating with or extending the API |
| [Design system](design-system.md) | Black liquid glass tokens, glass recipe, typography, spacing, motion, do/don't | You are building or reviewing UI |
| [Deployment](deployment.md) | Docker, Compose, environment variables, static hosting, TLS, production checklist | You are putting this on a host |
| [Testing](testing.md) | Vitest and xUnit suites, coverage, how to run, CI | You changed code and need to prove it works |
| [Security](security.md) | Threat model for a simulation, headers, CORS, rate limiting, secrets, and what real money would require | You are deploying publicly or reviewing risk |
| [Accessibility](accessibility.md) | What is implemented, how to test it, known gaps | You changed UI or want to audit it |
| [Performance](performance.md) | Bundle and rendering approach, budgets, how to measure honestly | You are adding weight or investigating slowness |
| [Contributing](contributing.md) | Workflow, code standards, review expectations | You are opening a pull request |
| [Roadmap](roadmap.md) | Phases, and the licensing gate that blocks real trading | You are planning what comes next |
| [FAQ](faq.md) | Product and developer questions | You have a question the other docs did not answer |

## Architecture decision records

Decisions that shape the system are recorded as ADRs. Each one states the
context, the decision, and the consequences, including the costs.

| ADR | Decision |
| --- | --- |
| [0001](adr/0001-monorepo.md) | One monorepo for web, API, and shared contracts |
| [0002](adr/0002-react-frontend.md) | React, Vite, and TypeScript for the frontend |
| [0003](adr/0003-csharp-backend.md) | C# ASP.NET Core minimal API for the backend |
| [0004](adr/0004-simulated-data.md) | Simulated data only, with honest labelling everywhere |
| [0005](adr/0005-liquid-glass-design.md) | Black liquid glass as the design language |
| [0006](adr/0006-idempotent-orders.md) | Idempotent simulated orders |

## Quick orientation

```text
apps/web        React + Vite + TypeScript single-page app (black liquid glass)
apps/api        C# ASP.NET Core minimal API, versioned under /api/v1
packages/shared TypeScript contracts mirrored by the C# records
docs            This documentation, plus screenshots/ and demo/
```

Run the whole stack with Docker Compose from the repository root:

```bash
docker compose up --build
# Web: http://localhost:8081
# API: http://localhost:5080/api/v1/health
```

Or run each side directly (Node.js 20+, .NET 8 SDK):

```bash
# Terminal 1: backend
cd apps/api/Northstar.Api
dotnet run --urls http://localhost:5080

# Terminal 2: frontend
cd apps/web
npm install
npm run dev
# Open http://localhost:5173
```

The frontend also runs without the backend. It falls back to a clearly
labelled demo mode using the same simulated catalog, and simulated orders in
that mode are labelled as demo fills. Backend-validated orders require the
API.

## Documentation conventions

- Endpoint paths are written exactly as routed, including the `/api/v1`
  prefix.
- Numbers in examples come from the seeded simulated catalog unless an
  example says otherwise. They are practice data, not market data.
- Performance and test claims describe how to measure or run, and only state
  a measured value with the method and the artifact it came from. There are
  no invented user counts, returns, ratings, uptime figures, or benchmarks
  anywhere in this documentation.
- The canonical company website is written exactly as
  <https://www.czernysystems.com> everywhere it appears.
