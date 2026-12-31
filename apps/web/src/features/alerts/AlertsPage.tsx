// Purpose: simulated price alerts with CRUD and triggered highlighting.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { Avatar } from "../../components/ui/Avatar";
import { EmptyState } from "../../components/ui/EmptyState";
import { Sheet } from "../../components/ui/Sheet";
import { Toggle } from "../../components/ui/Toggle";
import { money, parseAmount } from "../../utils/format";
import { alertTriggered } from "../../utils/math";
import { triggeredAlerts } from "../../state/logic";
import type { PriceAlert } from "../../types";

export function AlertsPage() {
  const app = useApp();
  const [editing, setEditing] = useState<PriceAlert | "new" | null>(null);
  const [symbol, setSymbol] = useState(app.assets[0]?.symbol ?? "NOVA");
  const [condition, setCondition] = useState<"above" | "below">("above");
  const [target, setTarget] = useState("");
  const triggered = triggeredAlerts(app.alerts, (s) => app.assetBySymbol(s)?.price);
  const openEditor = (alert: PriceAlert | "new") => {
    if (alert === "new") { const first = app.assets[0]; setSymbol(first?.symbol ?? "NOVA"); setCondition("above"); setTarget(first ? String(first.price) : ""); }
    else { setSymbol(alert.symbol); setCondition(alert.condition); setTarget(String(alert.targetPrice)); }
    setEditing(alert);
  };
  const save = () => {
    const value = parseAmount(target); if (!(value > 0)) return;
    app.saveAlert({ id: editing !== "new" && editing ? editing.id : undefined, symbol, condition,
      targetPrice: value, active: editing !== "new" && editing ? editing.active : true });
    app.toast("Simulated alert saved", `${symbol} ${condition} ${money(value)}`);
    setEditing(null);
  };
  return (
    <div className="page">
      <h1>Price alerts</h1>
      <p className="muted">Practice reminders tied to simulated prices. An alert is a prompt to think, not a trading signal.</p>
      {triggered.length > 0 && <p role="status" className="badge" style={{ margin: "1rem 0" }}>
        {triggered.length} simulated alert{triggered.length === 1 ? " has" : "s have"} triggered at current simulated prices</p>}
      <div style={{ margin: "1rem 0" }}>
        <GlassButton variant="primary" onClick={() => openEditor("new")}>+ New simulated alert</GlassButton>
      </div>
      <div className="grid">
        {app.alerts.length === 0
          ? <EmptyState icon="♪" title="No alerts yet" body="Set a simulated price target and Northstar will flag when the practice price crosses it." />
          : app.alerts.map((alert) => {
            const asset = app.assetBySymbol(alert.symbol);
            const hit = alert.active && asset ? alertTriggered(alert.condition, alert.targetPrice, asset.price) : false;
            return (
              <GlassCard key={alert.id}>
                <div style={{ display: "flex", gap: ".9rem", alignItems: "center", flexWrap: "wrap" }}>
                  <Avatar name={alert.symbol} />
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <strong>{alert.symbol} {alert.condition} {money(alert.targetPrice)}</strong>
                    {hit && <> <span className="badge">Triggered (simulated)</span></>}
                    <p className="muted small" style={{ margin: 0 }}>
                      Current simulated price {asset ? money(asset.price) : "—"} · {alert.active ? "active" : "paused"}</p>
                  </div>
                  <Toggle checked={alert.active} label={`${alert.active ? "Pause" : "Resume"} ${alert.symbol} alert`}
                    onChange={(active) => app.saveAlert({ ...alert, active })} />
                  <GlassButton small onClick={() => openEditor(alert)}>Edit</GlassButton>
                  <GlassButton small variant="danger" onClick={() => {
                    app.deleteAlert(alert.id); app.toast("Alert deleted", alert.symbol, "info"); }}>Delete</GlassButton>
                </div>
              </GlassCard>
            );
          })}
      </div>
      {editing && <Sheet title={editing === "new" ? "New price alert (simulated)" : "Edit price alert"} onClose={() => setEditing(null)}>
        <div className="field"><label htmlFor="al-symbol">Simulated asset</label>
          <select id="al-symbol" className="select" value={symbol}
            onChange={(e) => { setSymbol(e.target.value); const a = app.assetBySymbol(e.target.value); if (a) setTarget(String(a.price)); }}>
            {app.assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol} — {a.name} ({money(a.price)})</option>)}
          </select></div>
        <div className="field"><label htmlFor="al-condition">Condition</label>
          <select id="al-condition" className="select" value={condition} onChange={(e) => setCondition(e.target.value as "above" | "below")}>
            <option value="above">At or above</option><option value="below">At or below</option>
          </select></div>
        <div className="field"><label htmlFor="al-target">Target price (USD, simulated)</label>
          <input id="al-target" className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></div>
        <GlassButton block variant="primary" disabled={!(parseAmount(target) > 0)} onClick={save}>Save simulated alert</GlassButton>
      </Sheet>}
    </div>
  );
}
