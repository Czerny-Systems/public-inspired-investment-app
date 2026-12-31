# Deployment

Northstar Invest deploys as two containers: a static web app served by
nginx, and the C# API on the ASP.NET Core runtime. Docker Compose runs the
pair anywhere Docker runs. The same two artifacts also fit the common
split deployment: static hosting or a CDN for the web build, any container
host for the API.

This document is honest about scope: deploying this system publishes a
**simulated practice app with one shared portfolio and no authentication**.
That is fine for a demo, a portfolio piece, or a classroom. It is not a
public multi-user product, and it must never take real money. The
production checklist at the end separates "safe to demo publicly" from
"required before real users".

## Artifacts

| Artifact | Built from | Runtime | Port |
| --- | --- | --- | --- |
| Web image | `apps/web/Dockerfile` | nginx 1.27 Alpine serving the Vite build | 80 |
| API image | `apps/api/Dockerfile` | ASP.NET Core 8 runtime, non-root (`$APP_UID`) | 8080 |

### Web image

Multi-stage: Node 20 Alpine runs `npm ci` and `npm run build`
(`tsc -b && vite build`), then the `dist` output is copied into nginx.
`VITE_API_BASE` is a **build argument**, baked into the bundle, because
Vite exposes `VITE_*` variables at build time. Changing the API origin
means rebuilding the web image. Nothing secret may ever go in a `VITE_*`
variable; it ships to every browser.

The shared contracts live outside `apps/web`, so the Compose build passes
`packages/shared/src` as an additional build context named `shared`, and
the Dockerfile copies it to `/packages/shared/src/` before building. If you
build the web image outside Compose, you must provide that context:

```bash
docker build \
  --build-context shared=./packages/shared/src \
  --build-arg VITE_API_BASE=https://api.your-domain.example \
  -t northstar-web ./apps/web
```

`nginx.conf` serves the SPA with a fallback to `index.html` (deep links
are query-string based, so one fallback covers them), caches hashed
`/assets/` files for a year as immutable, and sets the same three security
headers as the API.

### API image

Multi-stage: the .NET 8 SDK restores and publishes in Release, then the
slim ASP.NET runtime image runs `Northstar.Api.dll` as the non-root
`$APP_UID` user. Defaults baked into the image:
`ASPNETCORE_ENVIRONMENT=Production`, `ASPNETCORE_URLS=http://+:8080`.
No secrets are baked in; there are no secrets in this system at all.
Configuration arrives through environment variables.

## Docker Compose (local or small host)

From the repository root:

```bash
docker compose up --build
# Web: http://localhost:8081
# API: http://localhost:5080/api/v1/health
```

Compose wires the pair for local use: the web image is built with
`VITE_API_BASE=http://localhost:5080`, and the API allows the browser
origin `http://localhost:8081` through `Cors__AllowedOrigins__0`. Stop
with `docker compose down`. API state is in-memory, so every restart
reseeds the practice portfolio; there are no volumes to back up.

Verify a Compose deployment end to end:

```bash
curl http://localhost:5080/api/v1/health
# {"status":"ok","mode":"simulated"}

curl http://localhost:5080/api/v1/portfolio
curl -X POST http://localhost:5080/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: deploy-check-1" \
  -d '{ "symbol": "NOVA", "side": "buy", "amountUsd": 10 }'
```

Then open the web app and confirm the header badge says "Connected to C#
API", not "Demo data (API offline)". The badge is the fastest truth check
in the system: if it says demo, the browser cannot reach the API origin
baked into the bundle, or CORS is rejecting it.

## Configuration reference

### Web (build time)

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_API_BASE` | Docker build arg, or `apps/web/.env` | Public API origin, e.g. `https://api.your-domain.example`. Empty in local dev, where Vite proxies `/api` to `localhost:5080` |

See `apps/web/.env.example`. Remember: build-time, browser-visible, never
secret.

### API (runtime)

ASP.NET Core configuration layering applies: `appsettings.json`, then
`appsettings.{Environment}.json`, then environment variables, where `__`
maps to the `:` section separator.

| Variable | Default | Purpose |
| --- | --- | --- |
| `ASPNETCORE_ENVIRONMENT` | `Production` in the image | `Development` enables Swagger and dev defaults |
| `ASPNETCORE_URLS` | `http://+:8080` in the image | Listen address inside the container |
| `Cors__AllowedOrigins__0` | `http://localhost:5173` in appsettings | Browser origin allowed to call the API. Add `__1`, `__2` for more |
| `Swagger__Enabled` | `false` | `true` publishes OpenAPI/Swagger UI outside Development |
| `RateLimit__PermitLimit` | `300` | Requests per minute per client on `/api/v1` |

`appsettings.Production.json` ships with a placeholder CORS origin
(`https://REPLACE-WITH-YOUR-FRONTEND-ORIGIN.example`) and Swagger off.
Override the origin through the environment; do not commit your real
deployment values back into the repository unless they are public and
intentional.

## Split deployment: static hosting plus API container

1. **Deploy the API container** to any container host (a small VM, a
   container platform, a home server behind a tunnel). Set
   `ASPNETCORE_ENVIRONMENT=Production` and
   `Cors__AllowedOrigins__0` to the exact frontend origin, scheme
   included, no trailing slash. Confirm `GET /api/v1/health` answers over
   HTTPS at the public API origin.
2. **Build the web app** with that API origin:
   `VITE_API_BASE=https://api.your-domain.example npm run build` in
   `apps/web`, or the Docker build above.
3. **Publish `apps/web/dist`** to any static host or CDN. Configure an SPA
   fallback to `index.html` for unknown paths, long-lived immutable
   caching for `/assets/*`, and no caching (or short caching) for
   `index.html` so new deploys take effect.
4. **Verify from a clean browser**: badge says "Connected to C# API", a
   simulated order fills, and the same idempotency key replays instead of
   double-filling.

Order matters: build the web bundle after the API origin is known and
stable. Rebuilding the frontend is the only way to change where it points.

## TLS and domains (operator steps)

The containers speak plain HTTP. TLS terminates in front of them. These
steps are the operator's, deliberately not automated by this repository:

1. Pick hostnames, for example `northstar.your-domain.example` for the web
   app and `api.northstar.your-domain.example` for the API, or serve both
   from one hostname with a path-based proxy.
2. Point DNS at your host or proxy.
3. Terminate TLS with a reverse proxy or platform feature that manages
   certificates for you (for example Caddy, Traefik, nginx with
   certbot, or your cloud load balancer). Redirect HTTP to HTTPS.
4. If both apps share one hostname, proxy `/api/` to the API container
   and everything else to the web container. Same-origin deployment lets
   you build the web app with an empty `VITE_API_BASE` and removes CORS
   from the picture entirely. This is the simplest production topology.
5. If origins differ, set `VITE_API_BASE` to the API's HTTPS origin at
   web build time and `Cors__AllowedOrigins__0` to the web HTTPS origin
   at API runtime. Both must match exactly, including scheme.
6. Confirm the padlock, then re-run the verification steps above over
   HTTPS. Mixed content (HTTPS page, HTTP API) will be blocked by the
   browser and the app will honestly fall back to demo mode.

The canonical Czerny Systems website is
<https://www.czernysystems.com>. Link to it exactly that way from any
deployment page, footer, or listing; never the bare domain.

## Health, logs, and monitoring

- `GET /health` for infrastructure probes (not rate limited).
- `GET /api/v1/health` to confirm simulated mode.
- The API logs order fills and rejections at Information level in
  Development configuration; `appsettings.Production.json` raises the
  default level to Warning. Structured logging is ASP.NET Core's built-in
  pipeline; point it at your aggregator through the platform's normal log
  collection. Order logs contain simulated symbols and amounts only.
- Alert on `/health` failures and on 5xx rates. There is no metrics
  endpoint today; adding one is a roadmap item, and inventing dashboard
  numbers before it exists would violate this project's honesty rules.

## Updating and rolling back

Both artifacts are immutable images. Update by building new images,
starting them, verifying health and the connected badge, then retiring
the old ones. Rollback is starting the previous image. Because API state
is in-memory and reseeds on restart, every API deploy resets the practice
portfolio; announce that to anyone using a shared demo, or accept it as
part of the demo's nature. Once persistence lands (roadmap), deploys gain
migration steps and this section must be rewritten with them.

## Production checklist

### Safe to demo publicly

- [ ] TLS terminated in front of both containers, HTTP redirects to HTTPS
- [ ] `ASPNETCORE_ENVIRONMENT=Production`
- [ ] `Cors__AllowedOrigins__0` is the exact frontend origin, not `*`,
      not the placeholder
- [ ] Web bundle built with the real `VITE_API_BASE` (or same-origin
      proxy with empty base)
- [ ] `Swagger__Enabled` left `false`, unless you deliberately publish
      the API contract
- [ ] `RateLimit__PermitLimit` reviewed for your audience (default 300/min)
- [ ] Header badge verified as "Connected to C# API" from a clean browser
- [ ] Simulated labelling visible: header badge, footer, trade flow
- [ ] Health check monitored, logs collected somewhere you will see them
- [ ] You accept that all visitors share one practice portfolio that
      resets on API restart

### Required before real users (not present today)

- [ ] Authentication and per-user data isolation
- [ ] PostgreSQL persistence with migrations, backups, and restore drills
- [ ] Privacy policy, terms, and data deletion path
- [ ] Abuse controls beyond rate limiting, especially before any social
      feature
- [ ] Accessibility audit with screen-reader testing
- [ ] Dependency and container image update process

### The licensing gate (out of scope, always explicit)

Real trading, real money, real market data, and real identity checks are
not deployment steps. They require broker-dealer licensing or a licensed
partner, KYC/AML identity verification, and market-data licenses. No
configuration change in this repository enables them, and none should be
attempted. See [Roadmap](roadmap.md) and [Security](security.md).

## Packaging (NuGet + npm)

Version 1.0.0 ships two publishable packages, both aimed at GitHub
Packages. Simulated data only, as everywhere in this project; neither
package connects to a real broker or real money.

### NuGet: CzernySystems.Northstar.Api

Package metadata lives in `apps/api/Northstar.Api/Northstar.Api.csproj`
(`PackageId`, `Version` 1.0.0, `Authors`, `Description`,
`PackageLicenseExpression` MIT, `RepositoryUrl`, `PackageTags`, and the
repository README as the package readme). On a machine with the .NET 8
SDK, from the repository root (Git Bash friendly):

```bash
# Build, test, then pack
dotnet build apps/api/Northstar.Api -c Release
dotnet test apps/api/Northstar.Api.Tests -c Release
dotnet pack apps/api/Northstar.Api -c Release -o artifacts
# -> artifacts/CzernySystems.Northstar.Api.1.0.0.nupkg
```

Publish to GitHub Packages (needs a token with `write:packages`; in
GitHub Actions the workflow `GITHUB_TOKEN` is used instead, see
`.github/workflows/publish-packages.yml`):

```bash
dotnet nuget push "artifacts/*.nupkg" \
  --source https://nuget.pkg.github.com/Czerny-Systems/index.json \
  --api-key "$GITHUB_TOKEN" \
  --skip-duplicate
```

Consume it:

```bash
dotnet add package CzernySystems.Northstar.Api --version 1.0.0 \
  --source https://nuget.pkg.github.com/Czerny-Systems/index.json
```

GitHub Packages requires authentication for NuGet restore too; keep the
token in a user-level `nuget.config` or environment variable, never in
the repository.

Honest caveat: the C# code was authored and reviewed in an environment
without the .NET SDK, so `dotnet pack` has not been run there. Your
local build, test, and pack are the verdict.

### npm: @czerny-systems/northstar-shared

The shared TypeScript contracts in `packages/shared` publish to GitHub
Packages (`https://npm.pkg.github.com`) via `publishConfig` in
`packages/shared/package.json`:

```bash
cd packages/shared
npm install
npm run build   # tsc -> dist/index.js + dist/index.d.ts
npm pack        # local tarball; nothing published
npm publish     # needs NODE_AUTH_TOKEN with write:packages
```

Consumers add a `.npmrc` (token via environment, never committed):

```ini
@czerny-systems:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
npm install @czerny-systems/northstar-shared@1.0.0
```

### Releases and workflow activation

Releases: https://github.com/Czerny-Systems/public-inspired-investment-app/releases
Packages: https://github.com/orgs/Czerny-Systems/packages

`.github/workflows/release.yml` verifies a release or `v*` tag
(frontend install/test/build, backend build/test/pack, shared pack,
artifacts uploaded) and `.github/workflows/publish-packages.yml`
publishes both packages with `GITHUB_TOKEN`
(`permissions: packages: write`). Both activate once the workflow
files are present in the repository; if a publishing token lacks
workflow permission, add them via the GitHub web UI or a regular
`git push` from an account that has it. Until then, the commands above
do the same work by hand.

Website: https://www.czernysystems.com
