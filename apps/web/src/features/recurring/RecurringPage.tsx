// Purpose: simulated recurring investment schedules with full CRUD.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { Avatar } from "../../components/ui/Avatar";
import { EmptyState } from "../../components/ui/EmptyState";
import { Sheet } from "../../components/ui/Sheet";
import { Toggle } from "../../components/ui/Toggle";
import { money, parseAmount } from "../../utils/format";
import { formatDate } from "../../utils/dates";
import { activeRecurringMonthlyTotal } from "../../state/logic";
import type { Frequency, RecurringPlan } from "../../types";

export function RecurringPage() {
  const app = useApp();
  const [editing, setEditing] = useState<RecurringPlan | "new" | null>(null);
  const [symbol, setSymbol] = useState(app.assets[0]?.symbol ?? "MKTX");
  const [amount, setAmount] = useState("50");
  const [frequency, setFrequency] = useState<Frequency>("weekly");
  const openEditor = (plan: RecurringPlan | "new") => {
    if (plan === "new") { setSymbol(app.assets[0]?.symbol ?? "MKTX"); setAmount("50"); setFrequency("weekly"); }
    else { setSymbol(plan.symbol); setAmount(String(plan.amountUsd)); setFrequency(plan.frequency); }
    setEditing(plan);
  };
  const save = () => {
    const value = parseAmount(amount);
    if (!(value > 0)) return;
    app.saveRecurring({ id: editing !== "new" && editing ? editing.id : undefined,
      symbol, amountUsd: value, frequency, active: editing !== "new" && editing ? editing.active : true });
    app.toast("Simulated recurring plan saved", `${money(value)} of ${symbol}, ${frequency}`);
    setEditing(null);
  };
  return (
    <div className="page">
      <h1>Recurring investments</h1>
      <p className="muted">Simulated automatic schedules for building the habit. No real purchase ever occurs.</p>
      <div className="stat-grid" style={{ margin: "1rem 0" }}>
        <div className="glass stat"><small>Active plans</small><strong>{app.recurring.filter((p) => p.active).length}</strong></div>
        <div className="glass stat"><small>Simulated monthly pace</small><strong>{money(activeRecurringMonthlyTotal(app.recurring))}</strong></div>
      </div>
      <GlassButton variant="primary" onClick={() => openEditor("new")}>+ New simulated plan</GlassButton>
      <div className="grid" style={{ marginTop: "1rem" }}>
        {app.recurring.length === 0
          ? <EmptyState icon="↻" title="No recurring plans" body="Create a simulated weekly or monthly schedule to rehearse automatic investing." />
          : app.recurring.map((plan) => (
            <GlassCard key={plan.id}>
              <div style={{ display: "flex", gap: ".9rem", alignItems: "center", flexWrap: "wrap" }}>
                <Avatar name={plan.symbol} />
                <div style={{ flex: 1, minWidth: 180 }}>
                  <strong>{money(plan.amountUsd)} of {plan.symbol}</strong>
                  <p className="muted small" style={{ margin: 0 }}>
                    {plan.frequency} · next simulated run {formatDate(plan.nextDate)} · {plan.active ? "active" : "paused"}</p>
                </div>
                <Toggle checked={plan.active} label={`${plan.active ? "Pause" : "Resume"} ${plan.symbol} plan`}
                  onChange={(active) => { app.saveRecurring({ ...plan, active });
                    app.toast(active ? "Plan resumed" : "Plan paused", plan.symbol, "info"); }} />
                <GlassButton small onClick={() => openEditor(plan)}>Edit</GlassButton>
                <GlassButton small variant="danger" onClick={() => {
                  app.deleteRecurring(plan.id); app.toast("Plan deleted", plan.symbol, "info"); }}>Delete</GlassButton>
              </div>
            </GlassCard>
          ))}
      </div>
      {editing && <Sheet title={editing === "new" ? "New recurring plan (simulated)" : "Edit recurring plan"} onClose={() => setEditing(null)}>
        <div className="field"><label htmlFor="rec-symbol">Simulated asset</label>
          <select id="rec-symbol" className="select" value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            {app.assets.map((a) => <option key={a.symbol} value={a.symbol}>{a.symbol} — {a.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="rec-amount">Amount per run (USD, simulated)</label>
          <input id="rec-amount" className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <div className="field"><label htmlFor="rec-freq">Frequency</label>
          <select id="rec-freq" className="select" value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
            <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="biweekly">Every two weeks</option><option value="monthly">Monthly</option>
          </select></div>
        <GlassButton block variant="primary" disabled={!(parseAmount(amount) > 0)} onClick={save}>Save simulated plan</GlassButton>
      </Sheet>}
    </div>
  );
}
