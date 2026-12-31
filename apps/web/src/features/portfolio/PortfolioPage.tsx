// Purpose: portfolio — allocation donut, performance chart, holdings
// table with gain/loss, cash, and shortcuts to orders/recurring.
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { EmptyState } from "../../components/ui/EmptyState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { SimulatedBadge } from "../../components/ui/SimulatedBadge";
import { Avatar } from "../../components/ui/Avatar";
import { DonutChart } from "../../components/charts/DonutChart";
import { LineChart } from "../../components/charts/LineChart";
import { money, pct, sharesFmt } from "../../utils/format";
import { allocation, holdingGain, portfolioSeries, portfolioValue, seriesChangePct } from "../../utils/math";
import type { Route } from "../../types";

export function PortfolioPage({ navigate }: { navigate: (r: Route) => void }) {
  const { assets, portfolio, source, orders } = useApp();
  const total = portfolioValue(portfolio, assets);
  const series = portfolioSeries(portfolio, assets);
  const change = seriesChangePct(series);
  const slices = allocation(portfolio, assets);
  return (
    <div className="page">
      <h1>Portfolio</h1>
      <p className="muted">Your simulated positions and cash, in one honest picture. <SimulatedBadge source={source} /></p>
      <div className="stat-grid" style={{ margin: "1rem 0" }}>
        <div className="glass stat"><small>Total simulated value</small><strong>{money(total)}</strong></div>
        <div className="glass stat"><small>Simulated cash</small><strong>{money(portfolio.cash)}</strong></div>
        <div className="glass stat"><small>Positions</small><strong>{portfolio.holdings.length}</strong></div>
        <div className="glass stat"><small>Simulated orders</small><strong>{orders.length}</strong></div>
      </div>
      <GlassCard strong>
        <h2>Performance (simulated history)</h2>
        <p className={change >= 0 ? "up" : "down"}>{pct(change)} across the simulated series — practice data, not a return promise.</p>
        <LineChart series={series} label="Simulated portfolio performance" />
      </GlassCard>
      <SectionHeader title="Allocation" />
      <GlassCard>
        <DonutChart slices={slices} centerLabel="Simulated total" centerValue={money(total)} />
      </GlassCard>
      <SectionHeader title="Holdings" action={<a href="#/orders">Order history</a>} />
      {portfolio.holdings.length === 0 ? (
        <EmptyState icon="◔" title="No simulated positions yet"
          body="Place a practice trade from Discover and it will appear here with its average cost."
          action={<GlassButton variant="primary" onClick={() => navigate({ name: "discover" })}>Discover assets</GlassButton>} />
      ) : (
        <GlassCard className="table-wrap" >
          <table>
            <caption className="sr-only">Simulated holdings with value and gain or loss</caption>
            <thead><tr><th scope="col">Asset</th><th scope="col" className="num">Shares</th>
              <th scope="col" className="num">Avg cost</th><th scope="col" className="num">Price (sim.)</th>
              <th scope="col" className="num">Value</th><th scope="col" className="num">Gain/loss</th></tr></thead>
            <tbody>
              {portfolio.holdings.map((holding) => {
                const asset = assets.find((a) => a.symbol === holding.symbol);
                const gain = holdingGain(holding, assets);
                return (
                  <tr key={holding.symbol}>
                    <td><button type="button" onClick={() => navigate({ name: "asset", param: holding.symbol })}
                      style={{ display: "flex", gap: ".6rem", alignItems: "center", fontWeight: 700 }}>
                      <Avatar name={holding.symbol} />{holding.symbol}</button>
                      <small className="muted">{asset?.name}</small></td>
                    <td className="num">{sharesFmt(holding.shares)}</td>
                    <td className="num">{money(holding.averageCost)}</td>
                    <td className="num">{asset ? money(asset.price) : "—"}</td>
                    <td className="num"><strong>{money(gain.value)}</strong></td>
                    <td className={`num ${gain.gain >= 0 ? "up" : "down"}`}>{money(gain.gain)}<br /><small>{pct(gain.gainPct)}</small></td>
                  </tr>
                );
              })}
              <tr><td><strong>Cash (simulated)</strong></td><td className="num">—</td><td className="num">—</td>
                <td className="num">—</td><td className="num"><strong>{money(portfolio.cash)}</strong></td><td className="num">—</td></tr>
            </tbody>
          </table>
        </GlassCard>
      )}
      <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: "1.2rem" }}>
        <GlassButton onClick={() => navigate({ name: "recurring" })}>Recurring plans</GlassButton>
        <GlassButton onClick={() => navigate({ name: "alerts" })}>Price alerts</GlassButton>
        <GlassButton variant="ghost" onClick={() => navigate({ name: "orders" })}>Activity</GlassButton>
      </div>
    </div>
  );
}
