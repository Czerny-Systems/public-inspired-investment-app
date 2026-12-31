// Purpose: home feed — simulated portfolio snapshot, movers, watchlist
// preview, practice notes, and community highlights.
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { AssetRow } from "../../components/ui/AssetRow";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { SimulatedBadge } from "../../components/ui/SimulatedBadge";
import { LineChart } from "../../components/charts/LineChart";
import { BarChart } from "../../components/charts/BarChart";
import { money, pct } from "../../utils/format";
import { portfolioSeries, portfolioValue, seriesChangePct } from "../../utils/math";
import { topMovers } from "../../utils/catalog";
import { HOME_NOTES } from "../../data/seed";
import type { Route } from "../../types";

export function HomePage({ navigate }: { navigate: (r: Route) => void }) {
  const { assets, portfolio, watchlists, posts, source, profile } = useApp();
  const total = portfolioValue(portfolio, assets);
  const series = portfolioSeries(portfolio, assets);
  const change = seriesChangePct(series);
  const watched = (watchlists[0]?.symbols ?? [])
    .map((s) => assets.find((a) => a.symbol === s)).filter(Boolean) as typeof assets;
  const open = (symbol: string) => navigate({ name: "asset", param: symbol });
  return (
    <div className="page">
      <p className="muted" style={{ marginBottom: 0 }}>Welcome back, {profile.displayName}</p>
      <h1>Practice like it matters.</h1>
      <GlassCard strong>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <small className="muted">Simulated portfolio value</small>
            <div className="hero-value">{money(total)}</div>
            <p className={change >= 0 ? "up" : "down"}>{change >= 0 ? "▲" : "▼"} {pct(change)} over simulated history</p>
            <p className="muted small">{money(portfolio.cash)} simulated cash available</p>
          </div>
          <SimulatedBadge source={source} />
        </div>
        <LineChart series={series} label="Simulated portfolio value history" />
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: ".6rem" }}>
          <GlassButton variant="primary" onClick={() => navigate({ name: "discover" })}>Find a practice trade</GlassButton>
          <GlassButton onClick={() => navigate({ name: "portfolio" })}>View portfolio</GlassButton>
          <GlassButton variant="ghost" onClick={() => navigate({ name: "learn" })}>Learn first</GlassButton>
        </div>
      </GlassCard>

      <SectionHeader title="Top simulated movers" action={<a href="#/discover">See all</a>} />
      <GlassCard className="list-card">
        {topMovers(assets).map((a) => <AssetRow key={a.symbol} asset={a} onOpen={open} />)}
      </GlassCard>
      <GlassCard style={{ marginTop: "1rem" }}>
        <h3>Day change comparison (simulated)</h3>
        <BarChart label="Simulated day change by asset"
          items={topMovers(assets, 6).map((a) => ({ label: a.symbol, value: a.dayChangePct }))} />
      </GlassCard>

      <SectionHeader title={watchlists[0] ? `Watchlist · ${watchlists[0].name}` : "Watchlists"}
        action={<a href="#/watchlists">Manage</a>} />
      <GlassCard className="list-card">
        {watched.length ? watched.map((a) => <AssetRow key={a.symbol} asset={a} onOpen={open} />)
          : <p className="muted" style={{ padding: "1rem" }}>Nothing watched yet. Star assets in Discover.</p>}
      </GlassCard>

      <SectionHeader title="Practice notes" />
      <div className="grid grid-2">
        {HOME_NOTES.map((note) => (
          <GlassCard key={note.title}><h3>{note.title}</h3><p className="muted">{note.body}</p></GlassCard>
        ))}
      </div>

      <SectionHeader title="From the simulated community" action={<a href="#/community">Open feed</a>} />
      <div className="grid">
        {posts.slice(0, 2).map((post) => (
          <GlassCard key={post.id}>
            <strong>{post.author}</strong> <span className="muted small">{post.handle} · simulated</span>
            <p>{post.text}</p>
            <p className="small muted">♥ {post.likes} · {post.comments.length} comments</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
