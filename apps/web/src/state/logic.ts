// Purpose: pure state transitions for watchlists/posts/alerts, kept out of
// the context provider so they are directly unit-testable.
import type { CommunityPost, PostComment, PriceAlert, RecurringPlan, Watchlist } from "../types";
export function toggleSymbolInList(list: Watchlist, symbol: string): Watchlist {
  return { ...list, symbols: list.symbols.includes(symbol)
    ? list.symbols.filter((s) => s !== symbol) : [...list.symbols, symbol] };
}
export const isWatched = (lists: Watchlist[], symbol: string): boolean =>
  lists.some((l) => l.symbols.includes(symbol));
export function toggleLike(posts: CommunityPost[], id: string): CommunityPost[] {
  return posts.map((p) => p.id === id
    ? { ...p, liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) } : p);
}
export function addComment(posts: CommunityPost[], id: string, comment: PostComment): CommunityPost[] {
  return posts.map((p) => p.id === id ? { ...p, comments: [...p.comments, comment] } : p);
}
export const upsertById = <T extends { id: string }>(items: T[], item: T): T[] =>
  items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? item : i)) : [item, ...items];
export const removeById = <T extends { id: string }>(items: T[], id: string): T[] =>
  items.filter((i) => i.id !== id);
export function activeRecurringMonthlyTotal(plans: RecurringPlan[]): number {
  const perMonth = { daily: 365 / 12, weekly: 52 / 12, biweekly: 26 / 12, monthly: 1 } as const;
  return plans.filter((p) => p.active).reduce((sum, p) => sum + p.amountUsd * perMonth[p.frequency], 0);
}
export function triggeredAlerts(alerts: PriceAlert[], priceOf: (symbol: string) => number | undefined): PriceAlert[] {
  return alerts.filter((a) => {
    if (!a.active) return false;
    const price = priceOf(a.symbol);
    if (price === undefined) return false;
    return a.condition === "above" ? price >= a.targetPrice : price <= a.targetPrice;
  });
}
export function normalizeWatchlists(raw: unknown, fallback: Watchlist[]): Watchlist[] {
  if (!Array.isArray(raw) || raw.length === 0) return fallback;
  if (raw.every((x) => typeof x === "string")) {
    return [{ id: "wl-api", name: "Watching", symbols: raw as string[], createdAt: new Date().toISOString() }];
  }
  const valid = raw.filter((x): x is Watchlist =>
    !!x && typeof x === "object" && typeof (x as Watchlist).id === "string" && Array.isArray((x as Watchlist).symbols));
  return valid.length ? valid : fallback;
}
