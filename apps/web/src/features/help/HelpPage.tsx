// Purpose: help center — searchable FAQ accordion plus shortcuts.
import { useMemo, useState } from "react";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { FAQ } from "../../data/learn";
import type { Route } from "../../types";

export function HelpPage({ navigate, replayOnboarding }: {
  navigate: (r: Route) => void; replayOnboarding: () => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(0);
  const visible = useMemo(() => FAQ.map((item, index) => ({ ...item, index }))
    .filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  return (
    <div className="page">
      <h1>Help &amp; FAQ</h1>
      <p className="muted">Answers about the simulation, your practice data, and where things live.</p>
      <SearchInput value={query} onChange={setQuery} label="Search help" placeholder="Search help…" />
      <GlassCard style={{ marginTop: "1rem" }}>
        {visible.length === 0
          ? <EmptyState icon="?" title="No answers match" body="Try a shorter search, or browse the Learn center." />
          : visible.map((item) => {
            const expanded = open === item.index;
            return (
              <div key={item.index} className="accordion-item">
                <h3 style={{ margin: 0 }}>
                  <button type="button" className="accordion-btn" aria-expanded={expanded}
                    aria-controls={`faq-panel-${item.index}`} id={`faq-btn-${item.index}`}
                    onClick={() => setOpen(expanded ? null : item.index)}>
                    {item.q}<span aria-hidden="true">{expanded ? "−" : "+"}</span>
                  </button>
                </h3>
                {expanded && <div className="accordion-panel" id={`faq-panel-${item.index}`}
                  role="region" aria-labelledby={`faq-btn-${item.index}`}>{item.a}</div>}
              </div>
            );
          })}
      </GlassCard>
      <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: "1.2rem" }}>
        <GlassButton onClick={replayOnboarding}>Replay welcome tour</GlassButton>
        <GlassButton onClick={() => navigate({ name: "learn" })}>Open Learn center</GlassButton>
        <GlassButton variant="ghost" onClick={() => navigate({ name: "legal", param: "terms" })}>Terms</GlassButton>
        <GlassButton variant="ghost" onClick={() => navigate({ name: "legal", param: "privacy" })}>Privacy</GlassButton>
      </div>
    </div>
  );
}
