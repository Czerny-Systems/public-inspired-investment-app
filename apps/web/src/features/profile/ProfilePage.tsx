// Purpose: profile & settings — display name, notification toggles,
// appearance (glass intensity, compact rows, reduced motion), investing
// defaults, data reset, and links to help/legal.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { Avatar } from "../../components/ui/Avatar";
import { ProgressRing } from "../../components/ui/ProgressRing";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { Sheet } from "../../components/ui/Sheet";
import { Toggle } from "../../components/ui/Toggle";
import { money, parseAmount } from "../../utils/format";
import { formatDate } from "../../utils/dates";
import { portfolioValue } from "../../utils/math";
import type { Preferences, Route } from "../../types";

export function ProfilePage({ navigate }: { navigate: (r: Route) => void }) {
  const app = useApp();
  const [name, setName] = useState(app.profile.displayName);
  const [resetOpen, setResetOpen] = useState(false);
  const prefs = app.profile.preferences;
  const total = portfolioValue(app.portfolio, app.assets);
  const investedShare = total ? (total - app.portfolio.cash) / total : 0;
  const setPrefs = (next: Preferences) => app.updateProfile({ ...app.profile, preferences: next });
  const notifRow = (key: keyof Preferences["notifications"], label: string, body: string) => (
    <div className="setting-row">
      <span><strong>{label}</strong><br /><small className="muted">{body}</small></span>
      <Toggle checked={prefs.notifications[key]} label={label}
        onChange={(v) => setPrefs({ ...prefs, notifications: { ...prefs.notifications, [key]: v } })} />
    </div>
  );
  return (
    <div className="page">
      <h1>Profile &amp; settings</h1>
      <GlassCard strong>
        <div style={{ display: "flex", gap: "1.1rem", alignItems: "center", flexWrap: "wrap" }}>
          <Avatar name={app.profile.displayName} round />
          <div style={{ flex: 1, minWidth: 200 }}>
            <h2 style={{ margin: 0 }}>{app.profile.displayName}</h2>
            <p className="muted small" style={{ margin: 0 }}>
              Practicing since {formatDate(app.profile.practiceSince)} · simulated account · {money(total)} simulated value</p>
          </div>
          <ProgressRing value={investedShare} label={`${Math.round(investedShare * 100)} percent of simulated portfolio invested`} />
        </div>
        <form style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: "1rem" }}
          onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return;
            app.updateProfile({ ...app.profile, displayName: name.trim() }); app.toast("Display name saved"); }}>
          <label className="sr-only" htmlFor="display-name">Display name</label>
          <input id="display-name" className="input" style={{ flex: 1, minWidth: 200 }} value={name}
            maxLength={40} onChange={(e) => setName(e.target.value)} />
          <GlassButton type="submit" variant="primary" disabled={!name.trim() || name.trim() === app.profile.displayName}>
            Save name</GlassButton>
        </form>
      </GlassCard>

      <SectionHeader title="Notifications (simulated)" />
      <GlassCard>
        {notifRow("priceAlerts", "Price alerts", "Flag when a simulated price crosses your target.")}
        {notifRow("orderUpdates", "Order updates", "Record a notification for every simulated fill.")}
        {notifRow("weeklyDigest", "Weekly practice digest", "A weekly summary of your simulated activity.")}
        {notifRow("community", "Community activity", "Likes and comments on your simulated posts.")}
      </GlassCard>

      <SectionHeader title="Appearance" />
      <GlassCard>
        <div className="field"><label htmlFor="glass-intensity">Liquid glass intensity</label>
          <select id="glass-intensity" className="select" value={prefs.appearance.glassIntensity}
            onChange={(e) => setPrefs({ ...prefs, appearance: { ...prefs.appearance,
              glassIntensity: e.target.value as Preferences["appearance"]["glassIntensity"] } })}>
            <option value="subtle">Subtle</option><option value="standard">Standard</option><option value="vivid">Vivid</option>
          </select></div>
        <div className="setting-row">
          <span><strong>Compact rows</strong><br /><small className="muted">Tighter asset lists.</small></span>
          <Toggle checked={prefs.appearance.compactRows} label="Compact rows"
            onChange={(v) => setPrefs({ ...prefs, appearance: { ...prefs.appearance, compactRows: v } })} />
        </div>
        <div className="setting-row">
          <span><strong>Reduce motion</strong><br /><small className="muted">Calm the springy transitions. Your system setting is always respected too.</small></span>
          <Toggle checked={prefs.appearance.reduceMotion} label="Reduce motion"
            onChange={(v) => setPrefs({ ...prefs, appearance: { ...prefs.appearance, reduceMotion: v } })} />
        </div>
      </GlassCard>

      <SectionHeader title="Investing defaults (simulated)" />
      <GlassCard>
        <div className="field"><label htmlFor="default-amount">Default trade amount (USD)</label>
          <input id="default-amount" className="input" inputMode="decimal"
            defaultValue={prefs.investing.defaultOrderAmount}
            onBlur={(e) => { const v = parseAmount(e.target.value);
              if (v > 0) { setPrefs({ ...prefs, investing: { ...prefs.investing, defaultOrderAmount: v } });
                app.toast("Default amount saved", money(v)); } }} /></div>
        <div className="setting-row">
          <span><strong>Two-step trade review</strong><br /><small className="muted">Always review amount, shares, and cash after before confirming a simulated order.</small></span>
          <Toggle checked={prefs.investing.confirmBeforeTrade} label="Two-step trade review"
            onChange={(v) => setPrefs({ ...prefs, investing: { ...prefs.investing, confirmBeforeTrade: v } })} />
        </div>
      </GlassCard>

      <SectionHeader title="Practice data" />
      <GlassCard>
        <p className="muted">Watchlists, orders, plans, alerts, posts, and preferences are stored on this device
          and synced to the practice API when it is reachable. Source right now: <strong>{app.source === "api" ? "practice API" : "labelled demo data"}</strong>.</p>
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
          <GlassButton onClick={() => navigate({ name: "help" })}>Help &amp; FAQ</GlassButton>
          <GlassButton onClick={() => navigate({ name: "legal", param: "risk" })}>Risk disclosure</GlassButton>
          <GlassButton variant="danger" onClick={() => setResetOpen(true)}>Reset practice data</GlassButton>
        </div>
      </GlassCard>
      {resetOpen && <Sheet title="Reset practice data?" onClose={() => setResetOpen(false)}>
        <p className="muted">This restores the simulated starting portfolio, watchlists, schedules, alerts,
          posts, and preferences on this device. It cannot be undone, and no real money is involved either way.</p>
        <div style={{ display: "flex", gap: ".6rem", marginTop: "1rem" }}>
          <GlassButton block onClick={() => setResetOpen(false)}>Keep my practice data</GlassButton>
          <GlassButton block variant="sell" onClick={() => { app.resetPracticeData(); setResetOpen(false);
            app.toast("Practice data reset", "Fresh simulated starting point.", "info"); }}>Reset everything</GlassButton>
        </div>
      </Sheet>}
    </div>
  );
}
