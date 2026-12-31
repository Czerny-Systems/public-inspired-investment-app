// Purpose: Northstar Invest single-page app. Views: Home feed, Portfolio,
// Discover/search, Watchlist, Profile, plus asset detail with a simulated
// fractional buy/sell flow. All market data is simulated and labelled.
// Black liquid glass theme. Deep links: ?view=portfolio, ?asset=NOVA;
// navigation keeps the URL in sync so every view is shareable.
import { useEffect, useMemo, useState } from "react";
import type { Asset, Portfolio } from "../../../packages/shared/src/index";
import { FEED } from "./data";
import { allocation, applyOrder, holdingValue, money, pct, portfolioValue, searchAssets, validateOrder } from "./lib";
import { loadState, submitOrder, toggleWatchlist, type AppState } from "./api";

type View = "home" | "portfolio" | "discover" | "watchlist" | "profile";
const VIEWS: View[] = ["home", "portfolio", "discover", "watchlist", "profile"];

function Sparkline({ points, up }: { points: number[]; up: boolean }) {
  const min = Math.min(...points), max = Math.max(...points);
  const range = max - min || 1;
  const path = points.map((p, i) =>
    `${(i / (points.length - 1)) * 100},${36 - ((p - min) / range) * 32}`).join(" ");
  return (
    <svg viewBox="0 0 100 40" className="spark" aria-hidden="true">
      <polyline points={path} fill="none" strokeWidth="2.5"
        stroke={up ? "#3ddc97" : "#ff7a72"} strokeLinejoin="round" />
    </svg>
  );
}

function BigChart({ points }: { points: number[] }) {
  const min = Math.min(...points), max = Math.max(...points);
  const range = max - min || 1;
  const line = points.map((p, i) =>
    `${(i / (points.length - 1)) * 640},${190 - ((p - min) / range) * 170}`).join(" ");
  return (
    <svg viewBox="0 0 640 210" className="bigchart" role="img"
      aria-label="Simulated price history chart">
      <polygon points={`0,210 ${line} 640,210`} fill="rgba(61,220,151,.14)" />
      <polyline points={line} fill="none" stroke="#3ddc97" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export default function App() {
  const params = new URLSearchParams(location.search);
  const initialView = (VIEWS.includes(params.get("view") as View)
    ? params.get("view") : "home") as View;
  const [view, setView] = useState<View>(initialView);
  const [state, setState] = useState<AppState | null>(null);
  const [selected, setSelected] = useState<string | null>(params.get("asset"));
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { loadState().then(setState); }, []);

  // Keep the URL in sync with navigation so views are deep-linkable,
  // and honour browser back/forward.
  useEffect(() => {
    const next = new URLSearchParams();
    if (selected) next.set("asset", selected);
    else if (view !== "home") next.set("view", view);
    const qs = next.toString();
    history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
    document.title = selected
      ? `${selected} (simulated) — Northstar Invest`
      : `${view[0].toUpperCase() + view.slice(1)} — Northstar Invest`;
  }, [view, selected]);

  useEffect(() => {
    const onPop = () => {
      const q = new URLSearchParams(location.search);
      setSelected(q.get("asset"));
      const v = q.get("view") as View;
      if (VIEWS.includes(v)) setView(v);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const assets = state?.assets ?? [];
  const portfolio: Portfolio = state?.portfolio ?? { cash: 0, holdings: [] };
  const watchlist = state?.watchlist ?? [];
  const total = useMemo(() => portfolioValue(portfolio, assets), [portfolio, assets]);
  const selectedAsset = assets.find((a) => a.symbol === selected) ?? null;

  if (!state) return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="brand"><span className="logo" aria-hidden="true">✦</span> Northstar Invest</div>
        <span className="badge">Simulated practice · no real money</span>
      </header>
      <main id="main" className="skeleton" aria-busy="true" aria-label="Loading simulated market">
        <section className="card" /><section className="card" /><section className="card" />
      </main>
    </div>
  );

  const openAsset = (symbol: string) => { setSelected(symbol); setNotice(null); };

  const toggleWatch = async (symbol: string) => {
    const watched = !watchlist.includes(symbol);
    setState({ ...state, watchlist: watched
      ? [...watchlist, symbol] : watchlist.filter((s) => s !== symbol) });
    if (state.source === "api") await toggleWatchlist(symbol, watched);
  };

  const assetRow = (asset: Asset) => (
    <button key={asset.symbol} className="row" onClick={() => openAsset(asset.symbol)}>
      <span className="avatar">{asset.symbol.slice(0, 2)}</span>
      <span className="row-main">
        <strong>{asset.symbol}</strong>
        <small>{asset.name} · {asset.kind}</small>
      </span>
      <Sparkline points={asset.history} up={asset.dayChangePct >= 0} />
      <span className="row-price">
        <strong>{money(asset.price)}</strong>
        <small className={asset.dayChangePct >= 0 ? "up" : "down"}>{pct(asset.dayChangePct)}</small>
      </span>
    </button>
  );

  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="brand"><span className="logo" aria-hidden="true">✦</span> Northstar Invest</div>
        <span className="badge">Simulated practice · no real money</span>
        <span className="badge subtle">
          {state.source === "api" ? "Connected to C# API" : "Demo data (API offline)"}
        </span>
      </header>

      <nav className="tabs" aria-label="Primary">
        {VIEWS.map((v) => (
          <button key={v} aria-current={view === v && !selectedAsset ? "page" : undefined}
            className={view === v && !selectedAsset ? "tab active" : "tab"}
            onClick={() => { setView(v); setSelected(null); }}>
            {v[0].toUpperCase() + v.slice(1)}
          </button>
        ))}
      </nav>

      {notice && <div className="notice" role="status">{notice}</div>}

      {selectedAsset ? (
        <AssetDetail asset={selectedAsset} portfolio={portfolio}
          watched={watchlist.includes(selectedAsset.symbol)}
          onWatch={() => toggleWatch(selectedAsset.symbol)}
          onBack={() => setSelected(null)}
          onTraded={(next, message) => { setState({ ...state, portfolio: next }); setNotice(message); }}
          source={state.source} />
      ) : view === "home" ? (
        <main id="main">
          <section className="hero card">
            <p className="muted">Portfolio value (simulated)</p>
            <h1>{money(total)}</h1>
            <p className="muted">{money(portfolio.cash)} cash ready to invest · fractional shares from $1</p>
            <div className="hero-actions">
              <button className="primary" onClick={() => setView("discover")}>Discover assets</button>
              <button onClick={() => setView("portfolio")}>View portfolio</button>
            </div>
          </section>
          <h2>Feed</h2>
          {FEED.map((post) => (
            <article key={post.text} className="card post">
              <header><strong>{post.author}</strong><span className="muted">{post.time}</span></header>
              <p>{post.text}</p>
            </article>
          ))}
          <h2>Movers (simulated)</h2>
          <section className="card list">
            {[...assets].sort((a, b) => Math.abs(b.dayChangePct) - Math.abs(a.dayChangePct))
              .slice(0, 4).map(assetRow)}
          </section>
        </main>
      ) : view === "portfolio" ? (
        <main id="main">
          <section className="card">
            <p className="muted">Total value (simulated)</p>
            <h1>{money(total)}</h1>
            <p className="muted">Cash {money(portfolio.cash)}</p>
            <h3>Allocation</h3>
            {allocation(portfolio, assets).map((slice) => (
              <div key={slice.label} className="alloc">
                <span>{slice.label}</span>
                <span className="bar"><span style={{ width: `${slice.share * 100}%` }} /></span>
                <span>{(slice.share * 100).toFixed(1)}% · {money(slice.value)}</span>
              </div>
            ))}
          </section>
          <h2>Holdings</h2>
          <section className="card list">
            {portfolio.holdings.length === 0 && (
              <div className="empty">
                <strong>No holdings yet.</strong>
                <p className="muted">Your simulated cash is ready when you are.</p>
                <button className="primary" onClick={() => setView("discover")}>Discover assets</button>
              </div>
            )}
            {portfolio.holdings.map((holding) => {
              const asset = assets.find((a) => a.symbol === holding.symbol)!;
              const gain = (asset.price - holding.averageCost) / holding.averageCost * 100;
              return (
                <button key={holding.symbol} className="row" onClick={() => openAsset(holding.symbol)}>
                  <span className="avatar">{holding.symbol.slice(0, 2)}</span>
                  <span className="row-main">
                    <strong>{holding.symbol}</strong>
                    <small>{holding.shares.toFixed(4)} shares · avg {money(holding.averageCost)}</small>
                  </span>
                  <span className="row-price">
                    <strong>{money(holdingValue(holding, assets))}</strong>
                    <small className={gain >= 0 ? "up" : "down"}>{pct(gain)} simulated</small>
                  </span>
                </button>
              );
            })}
          </section>
        </main>
      ) : view === "discover" ? (
        <main id="main">
          <h1>Discover</h1>
          <label className="muted small" htmlFor="asset-search">Search the simulated catalog</label>
          <input id="asset-search" className="search" type="search"
            placeholder="Search simulated assets by name or symbol…"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          {(() => {
            const results = searchAssets(assets, query);
            return results.length ? (
              <section className="card list" aria-label={`${results.length} simulated assets`}>
                {results.map(assetRow)}
              </section>
            ) : (
              <section className="card empty">
                <strong>No simulated assets match “{query}”.</strong>
                <p className="muted">Try a symbol like NOVA, or a kind like etf.</p>
                <button onClick={() => setQuery("")}>Clear search</button>
              </section>
            );
          })()}
        </main>
      ) : view === "watchlist" ? (
        <main id="main">
          <h1>Watchlist</h1>
          <p className="muted">Assets you are researching before any simulated order.</p>
          <section className="card list">
            {assets.filter((a) => watchlist.includes(a.symbol)).map(assetRow)}
            {watchlist.length === 0 && (
              <div className="empty">
                <strong>Nothing watched yet.</strong>
                <p className="muted">Star an asset from its detail page and it will wait for you here.</p>
                <button className="primary" onClick={() => setView("discover")}>Discover assets</button>
              </div>
            )}
          </section>
        </main>
      ) : (
        <main id="main">
          <section className="card profile">
            <span className="avatar big">JC</span>
            <h1>Practice Investor</h1>
            <p className="muted">Learning account · simulated funds only · no real brokerage connection</p>
            <div className="stats">
              <div><strong>{money(total)}</strong><small>Portfolio</small></div>
              <div><strong>{portfolio.holdings.length}</strong><small>Holdings</small></div>
              <div><strong>{watchlist.length}</strong><small>Watching</small></div>
            </div>
            <p>Built by Czerny Systems as an original design study. Prices, companies,
              and returns on this page are simulated for practice.</p>
          </section>
        </main>
      )}

      <footer className="footer">
        Northstar Invest is a practice project by{" "}
        <a href="https://www.czernysystems.com">https://www.czernysystems.com</a>.
        Not financial advice. No real trading.
      </footer>
    </div>
  );
}

function AssetDetail({ asset, portfolio, watched, onWatch, onBack, onTraded, source }: {
  asset: Asset; portfolio: Portfolio; watched: boolean;
  onWatch: () => void; onBack: () => void;
  onTraded: (next: Portfolio, message: string) => void;
  source: "api" | "demo";
}) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const held = portfolio.holdings.find((h) => h.symbol === asset.symbol);
  const amountUsd = Number(amount);
  const estShares = amountUsd > 0 ? amountUsd / asset.price : 0;

  const review = () => {
    const check = validateOrder(side, amountUsd, portfolio, asset);
    if (!check.ok) { setError(check.error); setConfirming(false); return; }
    setError(null); setConfirming(true);
  };

  const trade = async () => {
    const check = validateOrder(side, amountUsd, portfolio, asset);
    if (!check.ok) { setError(check.error); setConfirming(false); return; }
    setBusy(true); setError(null);
    const idempotencyKey = crypto.randomUUID();
    try {
      if (source === "api") {
        const result = await submitOrder({ symbol: asset.symbol, side, amountUsd, idempotencyKey });
        onTraded(applyOrder(portfolio, asset, side, amountUsd),
          `Simulated ${side} filled by API: ${result.shares.toFixed(4)} ${asset.symbol} for ${money(amountUsd)} (order ${result.orderId}).`);
      } else {
        onTraded(applyOrder(portfolio, asset, side, amountUsd),
          `Simulated ${side} filled in demo mode: ${estShares.toFixed(4)} ${asset.symbol} for ${money(amountUsd)}. Start the C# API for backend-validated orders.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Order failed.");
    } finally { setBusy(false); setConfirming(false); }
  };

  return (
    <main id="main">
      <button className="back" onClick={onBack}>← Back</button>
      <section className="card">
        <div className="detail-head">
          <div>
            <h1>{asset.symbol}</h1>
            <p className="muted">{asset.name} · {asset.kind} · simulated price</p>
          </div>
          <button onClick={onWatch} aria-pressed={watched}>
            {watched ? "★ Watching" : "☆ Watch"}
          </button>
        </div>
        <p className="price">{money(asset.price)}{" "}
          <span className={asset.dayChangePct >= 0 ? "up" : "down"}>{pct(asset.dayChangePct)} today (simulated)</span>
        </p>
        <BigChart points={asset.history} />
        <p>{asset.blurb}</p>
        <p className="muted">{held
          ? `You hold ${held.shares.toFixed(4)} shares, average cost ${money(held.averageCost)}.`
          : "You do not hold this asset yet."}</p>
      </section>

      <section className="card trade" aria-label="Simulated trade">
        <div className="segmented">
          <button aria-pressed={side === "buy"} className={side === "buy" ? "active" : ""}
            onClick={() => { setSide("buy"); setConfirming(false); }}>Buy</button>
          <button aria-pressed={side === "sell"} className={side === "sell" ? "active" : ""}
            onClick={() => { setSide("sell"); setConfirming(false); }}>Sell</button>
        </div>
        <label htmlFor="trade-amount">
          Amount (USD, fractional)
          <input id="trade-amount" inputMode="decimal" value={amount}
            aria-invalid={error ? true : undefined}
            aria-describedby="trade-estimate trade-error"
            onChange={(e) => { setAmount(e.target.value); setConfirming(false); }} />
        </label>
        <div className="chips" aria-label="Quick amounts">
          {[10, 25, 50, 100].map((quick) => (
            <button key={quick} type="button" className="chip"
              onClick={() => { setAmount(String(quick)); setConfirming(false); }}>
              ${quick}
            </button>
          ))}
        </div>
        <p className="muted" id="trade-estimate">Estimated {estShares.toFixed(4)} shares at the simulated price.
          Cash available: {money(portfolio.cash)}.</p>
        {error && <p className="error" id="trade-error" role="alert">{error}</p>}
        {confirming ? (
          <>
            <p className="confirm-summary" role="status">
              Confirm simulated {side}: <strong>{money(amountUsd)}</strong> of{" "}
              <strong>{asset.symbol}</strong> ≈ {estShares.toFixed(4)} shares at{" "}
              {money(asset.price)}. No real money moves.
            </p>
            <button className="primary wide" disabled={busy} onClick={trade}>
              {busy ? "Submitting…" : `Confirm simulated ${side}`}
            </button>
            <button className="wide" disabled={busy} onClick={() => setConfirming(false)}
              style={{ marginTop: 10 }}>
              Back to edit
            </button>
          </>
        ) : (
          <button className="primary wide" disabled={busy} onClick={review}>
            Review simulated {side}
          </button>
        )}
        <p className="muted small">Orders carry an idempotency key, so a retried submit
          cannot fill twice. Nothing here touches real money.</p>
      </section>
    </main>
  );
}
