// Purpose: orders/activity history with side filter and search.
import { useMemo, useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { Avatar } from "../../components/ui/Avatar";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { money, sharesFmt } from "../../utils/format";
import { formatDateTime } from "../../utils/dates";
import type { Route } from "../../types";

type Filter = "all" | "buy" | "sell";
export function OrdersPage({ navigate }: { navigate: (r: Route) => void }) {
  const { orders } = useApp();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => orders.filter((o) =>
    (filter === "all" || o.side === filter) &&
    o.symbol.toLowerCase().includes(query.trim().toLowerCase())), [orders, filter, query]);
  const bought = orders.filter((o) => o.side === "buy").reduce((s, o) => s + o.amountUsd, 0);
  const sold = orders.filter((o) => o.side === "sell").reduce((s, o) => s + o.amountUsd, 0);
  return (
    <div className="page">
      <h1>Orders &amp; activity</h1>
      <p className="muted">Every simulated fill, newest first. Audit your own practice decisions here.</p>
      <div className="stat-grid" style={{ margin: "1rem 0" }}>
        <div className="glass stat"><small>Simulated orders</small><strong>{orders.length}</strong></div>
        <div className="glass stat"><small>Total bought (sim.)</small><strong>{money(bought)}</strong></div>
        <div className="glass stat"><small>Total sold (sim.)</small><strong>{money(sold)}</strong></div>
      </div>
      <SearchInput value={query} onChange={setQuery} label="Search orders by symbol" placeholder="Search by symbol…" />
      <div className="chip-row" role="group" aria-label="Filter by side" style={{ margin: ".7rem 0" }}>
        {([["all", "All"], ["buy", "Buys"], ["sell", "Sells"]] as [Filter, string][]).map(([id, label]) => (
          <Chip key={id} pressed={filter === id} onClick={() => setFilter(id)}>{label}</Chip>
        ))}
      </div>
      {visible.length === 0
        ? <EmptyState icon="≣" title="No simulated orders match" body="Place a practice trade and its fill will be recorded here."
            action={<GlassButton variant="primary" onClick={() => navigate({ name: "discover" })}>Discover assets</GlassButton>} />
        : <GlassCard className="list-card">
            {visible.map((order) => (
              <button key={order.id} type="button" className="row"
                aria-label={`${order.side} ${order.symbol}, ${money(order.amountUsd)}, simulated fill on ${formatDateTime(order.createdAt)}`}
                onClick={() => navigate({ name: "asset", param: order.symbol })}>
                <Avatar name={order.symbol} />
                <span className="row-main">
                  <strong><span className={order.side === "buy" ? "up" : "down"}>{order.side === "buy" ? "Bought" : "Sold"}</span> {order.symbol}</strong>
                  <small>{formatDateTime(order.createdAt)} · {sharesFmt(order.shares)} shares @ {money(order.price)} · {order.source === "api" ? "practice API" : "demo data"}</small>
                </span>
                <span className="row-price"><strong>{money(order.amountUsd)}</strong><small className="muted">filled · simulated</small></span>
              </button>
            ))}
          </GlassCard>}
    </div>
  );
}
