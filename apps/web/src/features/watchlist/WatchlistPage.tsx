// Purpose: multiple watchlists with full CRUD — create, rename, delete,
// add/remove symbols, switch lists.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { AssetRow } from "../../components/ui/AssetRow";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { Sheet } from "../../components/ui/Sheet";
import { searchAssets } from "../../utils/catalog";
import type { Route } from "../../types";

export function WatchlistPage({ navigate }: { navigate: (r: Route) => void }) {
  const app = useApp();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [rename, setRename] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [query, setQuery] = useState("");
  const active = app.watchlists.find((l) => l.id === activeId) ?? app.watchlists[0];
  const activeAssets = (active?.symbols ?? [])
    .map((s) => app.assetBySymbol(s)).filter(Boolean) as typeof app.assets;
  return (
    <div className="page">
      <h1>Watchlists</h1>
      <p className="muted">Decision queues for simulated assets. Saved on this device and synced to the practice API when reachable.</p>
      <div className="chip-row" role="group" aria-label="Your watchlists">
        {app.watchlists.map((list) => (
          <Chip key={list.id} pressed={active?.id === list.id} onClick={() => setActiveId(list.id)}>
            {list.name} · {list.symbols.length}</Chip>
        ))}
      </div>
      <GlassCard style={{ marginTop: "1rem" }}>
        <h2>Create a list</h2>
        <form onSubmit={(e) => { e.preventDefault(); if (!newName.trim()) return;
          const list = app.createWatchlist(newName); setActiveId(list.id); setNewName("");
          app.toast("Watchlist created", list.name); }}
          style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
          <label className="sr-only" htmlFor="wl-name">New watchlist name</label>
          <input id="wl-name" className="input" style={{ flex: 1, minWidth: 200 }} value={newName}
            placeholder="e.g. Dividend ideas" onChange={(e) => setNewName(e.target.value)} />
          <GlassButton type="submit" variant="primary" disabled={!newName.trim()}>Create list</GlassButton>
        </form>
      </GlassCard>
      {!active ? (
        <div style={{ marginTop: "1rem" }}><EmptyState icon="★" title="No watchlists yet"
          body="Create your first list above, then add simulated assets to track." /></div>
      ) : <>
        <div className="section-head"><h2>{active.name}</h2>
          <span style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
            <GlassButton small onClick={() => setAddOpen(true)}>+ Add asset</GlassButton>
            <GlassButton small onClick={() => setRename(active.name)}>Rename</GlassButton>
            <GlassButton small variant="danger" onClick={() => {
              app.deleteWatchlist(active.id); setActiveId(null); app.toast("Watchlist deleted", active.name, "info");
            }}>Delete</GlassButton>
          </span></div>
        {activeAssets.length === 0
          ? <EmptyState icon="☆" title="This list is empty" body="Add simulated assets you want to keep an eye on before deciding."
              action={<GlassButton variant="primary" onClick={() => setAddOpen(true)}>Add an asset</GlassButton>} />
          : <GlassCard className="list-card">
              {activeAssets.map((asset) => (
                <AssetRow key={asset.symbol} asset={asset}
                  onOpen={(s) => navigate({ name: "asset", param: s })}
                  trailing={<button type="button" className="icon-btn" style={{ marginRight: ".5rem" }}
                    aria-label={`Remove ${asset.symbol} from ${active.name}`}
                    onClick={() => { app.toggleWatch(active.id, asset.symbol); app.toast(`Removed ${asset.symbol}`, active.name, "info"); }}>✕</button>} />
              ))}
            </GlassCard>}
      </>}
      {rename !== null && active && <Sheet title="Rename watchlist" onClose={() => setRename(null)}>
        <form onSubmit={(e) => { e.preventDefault(); app.renameWatchlist(active.id, rename);
          app.toast("Watchlist renamed", rename); setRename(null); }}>
          <div className="field"><label htmlFor="wl-rename">List name</label>
            <input id="wl-rename" className="input" data-autofocus value={rename} onChange={(e) => setRename(e.target.value)} /></div>
          <GlassButton block variant="primary" type="submit" disabled={!rename.trim()}>Save name</GlassButton>
        </form>
      </Sheet>}
      {addOpen && active && <Sheet title={`Add to ${active.name}`} onClose={() => setAddOpen(false)}>
        <SearchInput value={query} onChange={setQuery} label="Search simulated assets to add" placeholder="Search simulated assets…" />
        <div style={{ marginTop: ".8rem" }}>
          {searchAssets(app.assets, query).map((asset) => {
            const inList = active.symbols.includes(asset.symbol);
            return <div key={asset.symbol} className="setting-row">
              <span><strong>{asset.symbol}</strong> <span className="muted small">{asset.name}</span></span>
              <GlassButton small variant={inList ? "primary" : "default"} aria-pressed={inList}
                onClick={() => app.toggleWatch(active.id, asset.symbol)}>{inList ? "★ Added" : "☆ Add"}</GlassButton>
            </div>;
          })}
        </div>
      </Sheet>}
    </div>
  );
}
