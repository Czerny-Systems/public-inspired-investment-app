// Purpose: catalog search/filter/sort — shared by Discover, Home, Watchlists.
import type { Asset, AssetKind } from "../types";
export type SortKey = "name" | "price-desc" | "price-asc" | "change-desc" | "change-asc";
export function searchAssets(assets: Asset[], query: string): Asset[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return assets;
  return assets.filter((a) => `${a.symbol} ${a.name} ${a.kind}`.toLowerCase().includes(needle));
}
export function filterByKind(assets: Asset[], kind: AssetKind | "all"): Asset[] {
  return kind === "all" ? assets : assets.filter((a) => a.kind === kind);
}
export function sortAssets(assets: Asset[], sort: SortKey): Asset[] {
  const copy = [...assets];
  switch (sort) {
    case "price-desc": return copy.sort((a, b) => b.price - a.price);
    case "price-asc": return copy.sort((a, b) => a.price - b.price);
    case "change-desc": return copy.sort((a, b) => b.dayChangePct - a.dayChangePct);
    case "change-asc": return copy.sort((a, b) => a.dayChangePct - b.dayChangePct);
    default: return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
}
export const topMovers = (assets: Asset[], count = 4): Asset[] => sortAssets(assets, "change-desc").slice(0, count);
export const bottomMovers = (assets: Asset[], count = 4): Asset[] => sortAssets(assets, "change-asc").slice(0, count);
export function relatedAssets(asset: Asset, assets: Asset[], count = 4): Asset[] {
  const sameKind = assets.filter((a) => a.symbol !== asset.symbol && a.kind === asset.kind);
  const rest = assets.filter((a) => a.symbol !== asset.symbol && a.kind !== asset.kind);
  return [...sameKind, ...rest].slice(0, count);
}
export const KIND_LABELS: Record<AssetKind, string> = { stock: "Stock", etf: "ETF", bond: "Bond fund", crypto: "Crypto" };
