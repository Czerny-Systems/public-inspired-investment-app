// Purpose: single learn article with related reading.
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { EmptyState } from "../../components/ui/EmptyState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { ARTICLES } from "../../data/learn";
import type { Route } from "../../types";

export function ArticlePage({ id, navigate }: { id: string; navigate: (r: Route) => void }) {
  const article = ARTICLES.find((a) => a.id === id);
  if (!article) return <div className="page"><EmptyState icon="▤" title="Article not found"
    body="That lesson does not exist in the learn center."
    action={<GlassButton variant="primary" onClick={() => navigate({ name: "learn" })}>Back to Learn</GlassButton>} /></div>;
  const related = ARTICLES.filter((a) => a.id !== id && a.category === article.category)
    .concat(ARTICLES.filter((a) => a.id !== id && a.category !== article.category)).slice(0, 3);
  return (
    <div className="page">
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate({ name: "learn" })}>← Learn</button>
      <p style={{ marginTop: ".8rem" }}><span className="badge badge-api">{article.category}</span>
        <span className="muted small"> · {article.minutes} min read · general education, not advice</span></p>
      <h1>{article.title}</h1>
      <p className="muted" style={{ fontSize: "1.08rem" }}>{article.summary}</p>
      <GlassCard style={{ marginTop: "1rem" }}>
        {article.body.map((paragraph, i) => <p key={i} style={{ marginBottom: "1rem" }}>{paragraph}</p>)}
      </GlassCard>
      <SectionHeader title="Keep learning" />
      <div className="grid grid-3">
        {related.map((r) => (
          <GlassCard key={r.id}><h3>{r.title}</h3><p className="muted small">{r.summary}</p>
            <button type="button" className="btn btn-sm"
              onClick={() => navigate({ name: "article", param: r.id })}>Read</button></GlassCard>
        ))}
      </div>
    </div>
  );
}
