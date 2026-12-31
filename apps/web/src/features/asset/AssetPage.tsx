// Purpose: asset detail — candlestick/line toggle, simulated stats,
// about, your position, watchlist + alert shortcuts, related assets,
// and the buy/sell sheet.
import { useMemo, useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { AssetRow } from "../../components/ui/AssetRow";
import { Avatar } from "../../components/ui/Avatar";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { SimulatedBadge } from "../../components/ui/SimulatedBadge";
import { Sheet } from "../../components/ui/Sheet";
import { Tabs } from "../../components/ui/Tabs";
import { CandlestickChart } from "../../components/charts/CandlestickChart";
import { LineChart } from "../../components/charts/LineChart";
import { money, moneyCompact, parseAmount, pct, sharesFmt } from "../../utils/format";
import { holdingGain } from "../../utils/math";
import { KIND_LABELS, relatedAssets } from "../../utils/catalog";
import { isWatched } from "../../state/logic";
import { TradeSheet } from "./TradeSheet";
import type { Route, Side } from "../../types";

export function AssetPage({ symbol, navigate }: { symbol: string; navigate: (r: Route) => void }) {
  const app = useApp();
  const asset = app.assetBySymbol(symbol);
  const [chart, setChart] = useState<"line" | "candles">("candles");
  const [range, setRange] = useState(60);
  const [tradeSide, setTradeSide] = useState<Side | null>(null);
  const [watchOpen, setWatchOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTarget, setAlertTarget] = useState("");
  const [alertCondition, setAlertCondition] = useState<"above" | "below">("above");
  const series = useMemo(() => (asset ? asset.history.slice(-range) : []), [asset, range]);

  if (!asset) return <div className="page"><EmptyState icon="⌕" title="Asset not found"
    body={`“${symbol}” is not in the simulated catalog.`}
    action={<GlassButton variant="primary" onClick={() => navigate({ name: "discover" })}>Browse Discover</GlassButton>} /></div>;

  const held = app.portfolio.holdings.find((h) => h.symbol === asset.symbol);
  const gain = held ? holdingGain(held, app.assets) : null;
  const high = Math.max(...asset.history); const low = Math.min(...asset.history);
  const watched = isWatched(app.watchlists, asset.symbol);
  const up = asset.dayChangePct >= 0;
  return (
    <div className="page">
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => history.back()}>← Back</button>
      <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginTop: ".6rem", flexWrap: "wrap" }}>
        <Avatar name={asset.symbol} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 style={{ margin: 0 }}>{asset.symbol}</h1>
          <p className="muted" style={{ margin: 0 }}>{asset.name} · {KIND_LABELS[asset.kind]} · fictional/simulated</p>
        </div>
        <SimulatedBadge source={app.source} />
      </div>
      <GlassCard strong style={{ marginTop: "1rem" }}>
        <div className="hero-value">{money(asset.price)}</div>
        <p className={up ? "up" : "down"}>{up ? "▲" : "▼"} {pct(asset.dayChangePct)} today (simulated)</p>
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", margin: ".7rem 0" }}>
          <Tabs label="Chart type" value={chart} onChange={setChart}
            tabs={[{ id: "candles", label: "Candlesticks" }, { id: "line", label: "Line" }]} />
          <div className="chip-row" role="group" aria-label="Chart range">
            {[{ n: 20, l: "20 pts" }, { n: 40, l: "40 pts" }, { n: 60, l: "All" }].map((r) => (
              <Chip key={r.n} pressed={range === r.n} onClick={() => setRange(r.n)}>{r.l}</Chip>
            ))}
          </div>
        </div>
        {chart === "candles"
          ? <CandlestickChart series={series} label={`${asset.symbol} simulated candlestick chart`} />
          : <LineChart series={series} label={`${asset.symbol} simulated price chart`} />}
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: ".8rem" }}>
          <GlassButton variant="buy" onClick={() => setTradeSide("buy")}>Buy (simulated)</GlassButton>
          <GlassButton variant="sell" onClick={() => setTradeSide("sell")} disabled={!held}>Sell</GlassButton>
          <GlassButton onClick={() => setWatchOpen(true)} aria-pressed={watched}>{watched ? "★ Watching" : "☆ Watch"}</GlassButton>
          <GlassButton onClick={() => { setAlertTarget(String(asset.price)); setAlertOpen(true); }}>♪ Price alert</GlassButton>
        </div>
        {!held && <p className="small muted">You do not hold {asset.symbol} yet, so Sell is disabled.</p>}
      </GlassCard>

      {held && gain && <>
        <SectionHeader title="Your simulated position" />
        <GlassCard><dl>
          <div className="kv"><dt>Shares</dt><dd>{sharesFmt(held.shares)}</dd></div>
          <div className="kv"><dt>Average cost</dt><dd>{money(held.averageCost)}</dd></div>
          <div className="kv"><dt>Current value (sim.)</dt><dd>{money(gain.value)}</dd></div>
          <div className="kv"><dt>Gain/loss</dt><dd className={gain.gain >= 0 ? "up" : "down"}>{money(gain.gain)} ({pct(gain.gainPct)})</dd></div>
        </dl></GlassCard>
      </>}

      <SectionHeader title="Simulated stats" />
      <div className="stat-grid">
        <div className="glass stat"><small>Simulated price</small><strong>{money(asset.price)}</strong></div>
        <div className="glass stat"><small>Day change</small><strong className={up ? "up" : "down"}>{pct(asset.dayChangePct)}</strong></div>
        <div className="glass stat"><small>History high</small><strong>{money(high)}</strong></div>
        <div className="glass stat"><small>History low</small><strong>{money(low)}</strong></div>
        <div className="glass stat"><small>Type</small><strong>{KIND_LABELS[asset.kind]}</strong></div>
        {asset.category && <div className="glass stat"><small>Category</small><strong>{asset.category}</strong></div>}
        {asset.dividendYieldPct !== undefined && <div className="glass stat"><small>Dividend yield (sim.)</small><strong>{asset.dividendYieldPct.toFixed(2)}%</strong></div>}
        {asset.riskLevel && <div className="glass stat"><small>Risk level</small><strong>{asset.riskLevel}</strong></div>}
        {asset.week52Low !== undefined && asset.week52High !== undefined &&
          <div className="glass stat"><small>52-week range (sim.)</small><strong>{money(asset.week52Low)} – {money(asset.week52High)}</strong></div>}
        {asset.simulatedMarketCapUsd !== undefined &&
          <div className="glass stat"><small>Simulated market cap</small><strong>{moneyCompact(asset.simulatedMarketCapUsd)}</strong></div>}
      </div>
      <SectionHeader title={`About ${asset.name}`} />
      <GlassCard><p>{asset.blurb}</p>
        <p className="muted">This is a fictional practice asset. Its price history is generated simulated data,
          not a market quote, and it cannot be bought with real money here.</p></GlassCard>

      <SectionHeader title="Related simulated assets" />
      <GlassCard className="list-card">
        {relatedAssets(asset, app.assets).map((a) => (
          <AssetRow key={a.symbol} asset={a} onOpen={(s) => navigate({ name: "asset", param: s })} />
        ))}
      </GlassCard>

      {tradeSide && <TradeSheet asset={asset} initialSide={tradeSide} onClose={() => setTradeSide(null)} />}
      {watchOpen && <Sheet title={`Watch ${asset.symbol}`} onClose={() => setWatchOpen(false)}>
        <p className="muted">Choose which simulated watchlists include {asset.symbol}.</p>
        {app.watchlists.map((list) => {
          const inList = list.symbols.includes(asset.symbol);
          return <div key={list.id} className="setting-row">
            <span><strong>{list.name}</strong><br /><small className="muted">{list.symbols.length} symbols</small></span>
            <GlassButton small variant={inList ? "primary" : "default"}
              aria-pressed={inList}
              onClick={() => { app.toggleWatch(list.id, asset.symbol);
                app.toast(inList ? `Removed from ${list.name}` : `Added to ${list.name}`); }}>
              {inList ? "★ In list" : "☆ Add"}</GlassButton>
          </div>;
        })}
        <GlassButton block style={{ marginTop: "1rem" }} onClick={() => { setWatchOpen(false); navigate({ name: "watchlists" }); }}>
          Manage watchlists</GlassButton>
      </Sheet>}
      {alertOpen && <Sheet title={`Price alert · ${asset.symbol}`} onClose={() => setAlertOpen(false)}>
        <p className="muted">Get a practice reminder when the simulated price crosses your target. Current simulated price: {money(asset.price)}.</p>
        <div className="field"><label htmlFor="alert-condition">Condition</label>
          <select id="alert-condition" className="select" value={alertCondition}
            onChange={(e) => setAlertCondition(e.target.value as "above" | "below")}>
            <option value="above">At or above</option><option value="below">At or below</option>
          </select></div>
        <div className="field"><label htmlFor="alert-target">Target price (USD, simulated)</label>
          <input id="alert-target" className="input" inputMode="decimal" value={alertTarget}
            onChange={(e) => setAlertTarget(e.target.value)} /></div>
        <GlassButton block variant="primary" disabled={!(parseAmount(alertTarget) > 0)}
          onClick={() => {
            app.saveAlert({ symbol: asset.symbol, condition: alertCondition, targetPrice: parseAmount(alertTarget), active: true });
            app.toast("Simulated alert set", `${asset.symbol} ${alertCondition} ${money(parseAmount(alertTarget))}`);
            setAlertOpen(false);
          }}>Create simulated alert</GlassButton>
      </Sheet>}
    </div>
  );
}
