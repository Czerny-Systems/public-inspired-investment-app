// Purpose: discover — search, category filters, sorting, top/bottom
// movers, and the full simulated catalog.
import { useMemo, useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { AssetRow } from "../../components/ui/AssetRow";
import { Chip } from "../../components/ui/Chip";
import { SearchInput } from "../../components/ui/SearchInput";
import { EmptyState } from "../../components/ui/EmptyState";
import { SectionHeader } from "../../components/ui/SectionHeader";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { bottomMovers, filterByKind, searchAssets, sortAssets, topMovers, type SortKey } from "../../utils/catalog";
import type { AssetKind, Route } from "../../types";

const CATEGORIES: { id: AssetKind | "all"; label: string }[] = [
  { id: "all", label: "All" }, { id: "stock", label: "Stocks" }, { id: "etf", label: "ETFs" },
  { id: "bond", label: "Bonds" }, { id: "crypto", label: "Crypto" },
];
const SORTS: { id: SortKey; label: string }[] = [
  { id: "name", label: "Name" }, { id: "change-desc", label: "Biggest gain" },
  { id: "change-asc", label: "Biggest drop" }, { id: "price-desc", label: "Price high" }, { id: "price-asc", label: "Price low" },
];
export function DiscoverPage({ navigate }: { navigate: (r: Route) => void }) {
  const { assets } = useApp();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useLocalStorage<AssetKind | "all">("northstar.discover.kind", "all");
  const [sort, setSort] = useLocalStorage<SortKey>("northstar.discover.sort", "name");
  const debounced = useDebouncedValue(query);
  const results = useMemo(
    () => sortAssets(filterByKind(searchAssets(assets, debounced), kind), sort),
    [assets, debounced, kind, sort]);
  const open = (symbol: string) => navigate({ name: "asset", param: symbol });
  return (
    <div className="page">
      <h1>Discover</h1>
      <p className="muted">A fictional simulated catalog for practice. Prices are invented and labelled simulated.</p>
      <SearchInput value={query} onChange={setQuery} label="Search simulated assets"
        placeholder="Search symbol, name, or type…" />
      <div className="chip-row" role="group" aria-label="Filter by category" style={{ marginTop: ".7rem" }}>
        {CATEGORIES.map((c) => <Chip key={c.id} pressed={kind === c.id} onClick={() => setKind(c.id)}>{c.label}</Chip>)}
      </div>
      <div className="field" style={{ maxWidth: 280 }}>
        <label htmlFor="discover-sort">Sort results</label>
        <select id="discover-sort" className="select" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>
      {!debounced && kind === "all" && <>
        <SectionHeader title="Top simulated movers" />
        <GlassCard className="list-card">{topMovers(assets).map((a) => <AssetRow key={a.symbol} asset={a} onOpen={open} />)}</GlassCard>
        <SectionHeader title="Biggest simulated drops" />
        <GlassCard className="list-card">{bottomMovers(assets).map((a) => <AssetRow key={a.symbol} asset={a} onOpen={open} />)}</GlassCard>
      </>}
      <SectionHeader title={`${results.length} simulated asset${results.length === 1 ? "" : "s"}`} />
      {results.length === 0
        ? <EmptyState icon="⌕" title="No matches" body="Try a different search or category. The simulated catalog is small on purpose." />
        : <GlassCard className="list-card">{results.map((a) => <AssetRow key={a.symbol} asset={a} onOpen={open} />)}</GlassCard>}
    </div>
  );
}
