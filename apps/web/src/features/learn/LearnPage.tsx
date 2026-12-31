// Purpose: learn center — article list with category filter, glossary
// with search. Content is original general education, not advice.
import { useMemo, useState } from "react";
import { GlassCard } from "../../components/ui/GlassCard";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { Tabs } from "../../components/ui/Tabs";
import { ARTICLES, GLOSSARY } from "../../data/learn";
import type { Route } from "../../types";

export function LearnPage({ navigate }: { navigate: (r: Route) => void }) {
  const [tab, setTab] = useState<"articles" | "glossary">("articles");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const categories = ["All", ...new Set(ARTICLES.map((a) => a.category))];
  const articles = useMemo(() => ARTICLES.filter((a) =>
    (category === "All" || a.category === category) &&
    `${a.title} ${a.summary}`.toLowerCase().includes(query.trim().toLowerCase())), [category, query]);
  const terms = useMemo(() => GLOSSARY.filter((g) =>
    `${g.term} ${g.definition}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  return (
    <div className="page">
      <h1>Learn</h1>
      <p className="muted">Plain-language investing education to pair with simulated practice. General education only, not financial advice.</p>
      <Tabs label="Learn sections" value={tab} onChange={setTab}
        tabs={[{ id: "articles", label: "Articles" }, { id: "glossary", label: "Glossary" }]} />
      <div style={{ marginTop: "1rem" }}>
        <SearchInput value={query} onChange={setQuery}
          label={tab === "articles" ? "Search articles" : "Search glossary"}
          placeholder={tab === "articles" ? "Search articles…" : "Search terms…"} />
      </div>
      {tab === "articles" ? <>
        <div className="chip-row" role="group" aria-label="Article categories" style={{ marginTop: ".7rem" }}>
          {categories.map((c) => <Chip key={c} pressed={category === c} onClick={() => setCategory(c)}>{c}</Chip>)}
        </div>
        <SectionHeader title={`${articles.length} article${articles.length === 1 ? "" : "s"}`} />
        {articles.length === 0
          ? <EmptyState icon="▤" title="No articles match" body="Try another search or category." />
          : <div className="grid grid-2">{articles.map((article) => (
              <GlassCard key={article.id}>
                <span className="badge badge-api">{article.category}</span>
                <h3 style={{ marginTop: ".6rem" }}>{article.title}</h3>
                <p className="muted">{article.summary}</p>
                <p className="small muted">{article.minutes} min read</p>
                <button type="button" className="btn btn-sm"
                  onClick={() => navigate({ name: "article", param: article.id })}>Read article</button>
              </GlassCard>
            ))}</div>}
      </> : <>
        <SectionHeader title={`${terms.length} term${terms.length === 1 ? "" : "s"}`} />
        {terms.length === 0
          ? <EmptyState icon="▤" title="No terms match" body="Try a shorter search." />
          : <GlassCard><dl>{terms.map((g) => (
              <div key={g.term} className="kv" style={{ alignItems: "flex-start" }}>
                <dt style={{ fontWeight: 750, color: "var(--ink)" }}>{g.term}</dt>
                <dd style={{ fontWeight: 400, maxWidth: "65%" }}>{g.definition}</dd>
              </div>))}</dl></GlassCard>}
      </>}
    </div>
  );
}
