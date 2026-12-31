// =============================================================================
// Purpose: capture REAL screenshots of the built Northstar Invest web app
// (apps/web/dist) with headless Chromium over the DevTools protocol. No
// generated imagery: every PNG is a direct browser capture of the running
// app, which labels its data as simulated on-screen. Onboarding is marked
// complete in localStorage first so the tour sheet does not cover screens;
// seed portfolio/watchlist data is left untouched.
//
// Usage:  cd apps/web && npm run build && cd ../..
//         node scripts/capture-screenshots.mjs
// Env:    CHROME_PATH=/path/to/chrome  (optional override)
// Output: docs/screenshots/phone-*.png (390x844 @2x) and desktop-*.png
//         (1440x900 @1x). SVG wrappers/hero/demo are built afterwards by
//         scripts/build-demo-assets.py.
// =============================================================================

// -----------------------------------------------------------------------------
// Imports
// -----------------------------------------------------------------------------
import { spawn } from "node:child_process"; // launch headless Chromium
import { createServer } from "node:http"; // static server for apps/web/dist
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; // fs access
import { extname, join, resolve } from "node:path"; // path helpers
import { fileURLToPath } from "node:url"; // locate repo root from this file

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------
const REPO_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url))); // repo root
const DIST_DIR = join(REPO_ROOT, "apps/web/dist"); // built frontend to serve
const OUT_DIR = join(REPO_ROOT, "docs/screenshots"); // screenshot destination
const DEBUG_PORT = 9333; // Chromium remote-debugging port (localhost only)
const STORE_KEY = "northstar-invest.v2"; // app localStorage key (AppContext)
const RENDER_WAIT_MS = 1100; // settle time for charts/animations per screen
const LOAD_TIMEOUT_MS = 20000; // hard cap waiting for a screen to render

// Screens to capture: file slug + hash route (see src/components/layout/nav.ts
// and src/App.tsx; watchlists is the canonical route, asset takes a symbol).
const PHONE_SCREENS = [
  { slug: "home", title: "Home —", hash: "#/" },
  { slug: "portfolio", title: "Portfolio —", hash: "#/portfolio" },
  { slug: "asset", title: "NOVA (simulated)", hash: "#/asset/NOVA" },
  { slug: "discover", title: "Discover —", hash: "#/discover" },
  { slug: "watchlist", title: "Watchlists —", hash: "#/watchlists" },
  { slug: "learn", title: "Learn —", hash: "#/learn" },
  { slug: "community", title: "Community —", hash: "#/community" },
  { slug: "profile", title: "Profile —", hash: "#/profile" },
];
const DESKTOP_SCREENS = [
  { slug: "home", title: "Home —", hash: "#/" },
  { slug: "portfolio", title: "Portfolio —", hash: "#/portfolio" },
  { slug: "discover", title: "Discover —", hash: "#/discover" },
];
const PHONE_VIEWPORT = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
const DESKTOP_VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const MIME_TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json" };

// -----------------------------------------------------------------------------
// Core Logic
// -----------------------------------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); // promise delay

// Find a Chromium binary: explicit env first, then Playwright's cache, then PATH names.
function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const home = process.env.HOME ?? "";
  const candidates = [
    ...globSync(join(home, ".cache/ms-playwright/chromium-*/chrome-linux64/chrome")),
    ...globSync(join(home, ".cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell")),
    "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/opt/meta-chromium/chrome",
  ];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error("No Chromium found; set CHROME_PATH to a chrome/chromium binary.");
  return found;
}

// Serve apps/web/dist on an ephemeral localhost port; SPA fallback to index.html.
function serveDist() {
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const filePath = join(DIST_DIR, urlPath === "/" ? "index.html" : urlPath);
    const target = existsSync(filePath) && extname(filePath) ? filePath : join(DIST_DIR, "index.html");
    res.writeHead(200, { "Content-Type": MIME_TYPES[extname(target)] ?? "application/octet-stream" });
    res.end(readFileSync(target));
  });
  return new Promise((resolveServer) =>
    server.listen(0, "127.0.0.1", () => resolveServer({ server, port: server.address().port })));
}

// Minimal CDP client over Node's built-in WebSocket.
async function connectCdp() {
  let targets = null;
  for (let attempt = 0; attempt < 50 && !targets; attempt++) {
    try { targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json(); }
    catch { await sleep(200); }
  }
  const page = targets?.find((t) => t.type === "page");
  if (!page) throw new Error("Chromium debugging target never appeared.");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => { socket.onopen = resolveOpen; socket.onerror = rejectOpen; });
  let nextId = 1;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
  };
  const send = (method, params = {}) => new Promise((resolveSend) => {
    const id = nextId++;
    pending.set(id, resolveSend);
    socket.send(JSON.stringify({ id, method, params }));
  });
  return { socket, send };
}

// Evaluate an expression in the page and return its value.
async function evaluate(send, expression) {
  const reply = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (reply.result?.exceptionDetails) throw new Error(`evaluate failed: ${expression}`);
  return reply.result?.result?.value;
}

// Wait until the app has rendered real content (past the loading skeleton).
async function waitForRender(send, expectedTitle = "") {
  const started = Date.now();
  while (Date.now() - started < LOAD_TIMEOUT_MS) {
    const state = await evaluate(send,
      `({ ready: document.readyState, text: document.body?.innerText ?? "", title: document.title })`);
    if (state.ready === "complete" && state.text.length > 200 && !state.text.includes("Loading simulated market")
        && (!expectedTitle || state.title.startsWith(expectedTitle))) {
      await sleep(RENDER_WAIT_MS); // let charts/animations settle
      return state;
    }
    await sleep(250);
  }
  throw new Error("Screen did not render within timeout.");
}

// Capture one screen at the current viewport emulation and write the PNG.
async function captureScreen(send, baseUrl, screen, prefix) {
  await send("Page.navigate", { url: `${baseUrl}/${screen.hash}` });
  const state = await waitForRender(send, screen.title);
  if (state.text.includes("Welcome to Northstar Invest")) throw new Error(`${prefix}-${screen.slug}: onboarding sheet still covering screen`);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const fileName = `${prefix}-${screen.slug}.png`;
  writeFileSync(join(OUT_DIR, fileName), Buffer.from(shot.result.data, "base64"));
  const simulated = /simulated/i.test(state.text) ? "simulated-label:yes" : "simulated-label:MISSING";
  console.log(`${fileName}  route=${screen.hash}  title="${state.title}"  ${simulated}`);
  if (!/simulated/i.test(state.text)) throw new Error(`${fileName}: no simulated labelling visible`);
}

// -----------------------------------------------------------------------------
// Exports / entry point
// -----------------------------------------------------------------------------
async function main() {
  if (!existsSync(join(DIST_DIR, "index.html"))) throw new Error("apps/web/dist missing; run npm run build first.");
  mkdirSync(OUT_DIR, { recursive: true });
  const { server, port } = await serveDist();
  const baseUrl = `http://127.0.0.1:${port}`;
  const chrome = spawn(findChrome(), [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    `--remote-debugging-port=${DEBUG_PORT}`, "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=/tmp/northstar-capture-profile`, "about:blank",
  ], { stdio: "ignore" });
  try {
    const { socket, send } = await connectCdp();
    await send("Page.enable");
    await send("Runtime.enable");
    // First load, then mark onboarding complete (seed data merges over it).
    await send("Page.navigate", { url: `${baseUrl}/#/` });
    await waitForRender(send).catch(() => {}); // onboarding sheet may cover; text still renders
    await evaluate(send, `localStorage.setItem(${JSON.stringify(STORE_KEY)}, JSON.stringify({ onboardingDone: true }))`);
    await send("Page.reload", { ignoreCache: true }); // re-read persisted state
    await waitForRender(send, "Home —");
    for (const [viewport, screens, prefix] of [
      [PHONE_VIEWPORT, PHONE_SCREENS, "phone"],
      [DESKTOP_VIEWPORT, DESKTOP_SCREENS, "desktop"],
    ]) {
      await send("Emulation.setDeviceMetricsOverride", viewport);
      await send("Emulation.setTouchEmulationEnabled", { enabled: viewport.mobile });
      for (const screen of screens) await captureScreen(send, baseUrl, screen, prefix);
    }
    socket.close();
  } finally {
    chrome.kill();
    server.close();
  }
  console.log("Done. Next: python3 scripts/build-demo-assets.py");
}

main().catch((error) => { console.error(error); process.exit(1); });
