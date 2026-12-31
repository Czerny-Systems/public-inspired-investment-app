// Purpose: multi-step, skippable onboarding. Stored via AppContext so it
// shows once; replayable from Help.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassButton } from "../../components/ui/GlassButton";
import { ProgressRing } from "../../components/ui/ProgressRing";

const STEPS = [
  { icon: "✦", title: "Welcome to Northstar Invest",
    body: "A black liquid-glass practice app for rehearsing investing decisions. Every company, price, and balance is simulated — no real money, no real trading, ever." },
  { icon: "◔", title: "Your simulated portfolio",
    body: "You start with practice cash and a few simulated positions. Watch allocation, average cost, and gain/loss move as you trade — that feedback loop is the teacher." },
  { icon: "≣", title: "Two-step simulated orders",
    body: "Enter a dollar amount, review estimated fractional shares and cash after, then confirm. Orders carry an idempotency key so a retry can never double-fill." },
  { icon: "★", title: "Watchlists, alerts, recurring",
    body: "Build decision queues, set simulated price alerts, and schedule recurring practice buys. Pair it with the Learn center and you have a complete rehearsal studio." },
];
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { completeOnboarding } = useApp();
  const [step, setStep] = useState(0);
  const finish = () => { completeOnboarding(); onDone(); };
  const current = STEPS[step];
  return (
    <div className="onboarding" role="dialog" aria-modal="true" aria-label="Welcome to Northstar Invest">
      <div className="onboarding-card glass glass-strong">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <span className="big-icon" aria-hidden="true">{current.icon}</span>
          <ProgressRing value={(step + 1) / STEPS.length} size={64}
            label={`Onboarding step ${step + 1} of ${STEPS.length}`} />
        </div>
        <h1 style={{ fontSize: "1.6rem" }}>{current.title}</h1>
        <p className="muted">{current.body}</p>
        <p><span className="badge">Simulated practice · no real money</span></p>
        <div className="dots" aria-hidden="true">
          {STEPS.map((_, i) => <span key={i} className={i === step ? "active" : ""} />)}
        </div>
        <div style={{ display: "flex", gap: ".6rem" }}>
          <GlassButton block variant="ghost" onClick={finish}>Skip</GlassButton>
          {step > 0 && <GlassButton block onClick={() => setStep(step - 1)}>Back</GlassButton>}
          {step < STEPS.length - 1
            ? <GlassButton block variant="primary" data-autofocus onClick={() => setStep(step + 1)}>Next</GlassButton>
            : <GlassButton block variant="primary" data-autofocus onClick={finish}>Start practicing</GlassButton>}
        </div>
      </div>
    </div>
  );
}
