// Purpose: desktop glass sidebar with the full navigation model.
import { NAV_ITEMS, isActiveRoute } from "./nav";
import { SimulatedBadge } from "../ui/SimulatedBadge";
export function Sidebar({ current, source }: { current: string; source: "api" | "demo" }) {
  return <aside className="sidebar">
    <div className="brand"><span className="logo" aria-hidden="true">✦</span> Northstar Invest</div>
    <nav aria-label="Primary" style={{ display: "flex", flexDirection: "column", gap: ".3rem" }}>
      {NAV_ITEMS.map((item) => (
        <a key={item.route} href={`#/${item.route}`}
          aria-current={isActiveRoute(current, item.route) ? "page" : undefined}>
          <span aria-hidden="true">{item.icon}</span>{item.label}
        </a>
      ))}
    </nav>
    <div className="sidebar-foot"><SimulatedBadge source={source} />
      <p className="small muted">Practice investing with simulated data. No real money, no real trading.</p></div>
  </aside>;
}
