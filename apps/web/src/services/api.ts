// Purpose: typed client for the versioned practice API (/api/v1), with
// normalizers mapping backend DTOs (packages/shared) onto frontend domain
// models. Every call has a timeout; callers fall back to clearly labelled
// simulated demo data when the API is unreachable. Base URL: VITE_API_BASE.
import type { Asset, OrderRecord, Portfolio, PriceAlert, Profile, RecurringPlan, Watchlist, CommunityPost, AppNotification, LearnArticle, GlossaryTerm } from "../types";
import { DEFAULT_PROFILE } from "../data/seed";

const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? "").replace(/\/$/, "");
export const REQUEST_TIMEOUT_MS = 6000;

export async function fetchWithTimeout(path: string, init?: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try { return await fetch(`${API_BASE}${path}`, { ...init, signal: controller.signal }); }
  finally { clearTimeout(timer); }
}
async function getJson<T>(path: string): Promise<T> {
  const res = await fetchWithTimeout(path);
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return (await res.json()) as T;
}
async function sendJson<T>(path: string, method: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetchWithTimeout(path, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const problem = (await res.json().catch(() => null)) as { detail?: string } | null;
    throw new Error(problem?.detail ?? `Request failed (${res.status}).`);
  }
  return (await res.json().catch(() => undefined)) as T;
}
/** Fire-and-forget sync: local simulated state stays the visible truth in
 *  demo mode; failures are swallowed by design and labelled in the UI. */
export function syncQuietly(promise: Promise<unknown>): void { void promise.catch(() => undefined); }

// --- Normalizers: backend DTO -> frontend model (tolerant of both) --------
type Raw = Record<string, unknown>;
const num = (v: unknown, fallback = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
export function normalizeAsset(raw: Raw): Asset {
  return {
    symbol: str(raw.symbol), name: str(raw.name),
    kind: (["stock", "etf", "crypto", "bond"].includes(str(raw.kind)) ? raw.kind : "stock") as Asset["kind"],
    price: num(raw.price), dayChangePct: num(raw.dayChangePct),
    history: Array.isArray(raw.history) ? raw.history.filter((n): n is number => typeof n === "number") : [],
    blurb: str(raw.blurb), category: str(raw.category) || undefined,
    dividendYieldPct: typeof raw.dividendYieldPct === "number" ? raw.dividendYieldPct : undefined,
    riskLevel: str(raw.riskLevel) || undefined,
    week52Low: typeof raw.week52Low === "number" ? raw.week52Low : undefined,
    week52High: typeof raw.week52High === "number" ? raw.week52High : undefined,
    simulatedMarketCapUsd: typeof raw.simulatedMarketCapUsd === "number" ? raw.simulatedMarketCapUsd : undefined,
  };
}
export function normalizePortfolio(raw: Raw): Portfolio {
  const holdings = Array.isArray(raw.holdings) ? raw.holdings : [];
  return { cash: num(raw.cash), holdings: holdings.map((h) => {
    const r = h as Raw;
    return { symbol: str(r.symbol), shares: num(r.shares), averageCost: num(r.averageCost) };
  }) };
}
export function normalizeOrder(raw: Raw): OrderRecord {
  return {
    id: str(raw.orderId) || str(raw.id), symbol: str(raw.symbol),
    side: raw.side === "sell" ? "sell" : "buy", amountUsd: num(raw.amountUsd),
    shares: num(raw.shares), price: num(raw.price), status: "filled-simulated",
    createdAt: str(raw.placedAtUtc) || str(raw.createdAt) || new Date().toISOString(),
    source: "api", idempotencyKey: str(raw.idempotencyKey),
  };
}
export function normalizeWatchlist(raw: Raw): Watchlist {
  return { id: str(raw.id), name: str(raw.name, "Watchlist"),
    symbols: Array.isArray(raw.symbols) ? raw.symbols.filter((s): s is string => typeof s === "string") : [],
    createdAt: str(raw.createdAtUtc) || str(raw.createdAt) || new Date().toISOString() };
}
export function normalizeRecurring(raw: Raw): RecurringPlan {
  const freq = str(raw.frequency);
  return { id: str(raw.id), symbol: str(raw.symbol), amountUsd: num(raw.amountUsd),
    frequency: (["daily", "weekly", "biweekly", "monthly"].includes(freq) ? freq : "weekly") as RecurringPlan["frequency"],
    nextDate: str(raw.nextRunAtUtc) || str(raw.nextDate) || new Date().toISOString(),
    active: typeof raw.isActive === "boolean" ? raw.isActive : raw.active !== false,
    createdAt: str(raw.startAtUtc) || str(raw.createdAt) || new Date().toISOString() };
}
export function normalizeAlert(raw: Raw): PriceAlert {
  return { id: str(raw.id), symbol: str(raw.symbol),
    condition: raw.condition === "below" ? "below" : "above",
    targetPrice: num(raw.targetPrice),
    active: typeof raw.isActive === "boolean" ? raw.isActive : raw.active !== false,
    createdAt: str(raw.createdAtUtc) || str(raw.createdAt) || new Date().toISOString() };
}
export function normalizePost(raw: Raw): CommunityPost {
  const comments = Array.isArray(raw.comments) ? raw.comments : [];
  return { id: str(raw.id), author: str(raw.author, "Practice member"),
    handle: str(raw.handle) || "@simulated-member",
    text: str(raw.body) || str(raw.text),
    createdAt: str(raw.createdAtUtc) || str(raw.createdAt) || new Date().toISOString(),
    likes: num(raw.likeCount ?? raw.likes), liked: raw.likedByMe === true || raw.liked === true,
    simulated: true,
    comments: comments.map((c) => { const r = c as Raw; return {
      id: str(r.id), author: str(r.author, "Practice member"),
      text: str(r.body) || str(r.text),
      createdAt: str(r.createdAtUtc) || str(r.createdAt) || new Date().toISOString() }; }) };
}
export function normalizeNotification(raw: Raw): AppNotification {
  return { id: str(raw.id), title: str(raw.title), body: str(raw.body),
    createdAt: str(raw.createdAtUtc) || str(raw.createdAt) || new Date().toISOString(),
    read: raw.isRead === true || raw.read === true };
}
export function normalizeProfile(raw: Raw): Profile {
  const base = structuredClone(DEFAULT_PROFILE);
  if (raw.preferences && typeof raw.preferences === "object") {
    return { displayName: str(raw.displayName, base.displayName),
      practiceSince: str(raw.practiceSince) || base.practiceSince,
      preferences: raw.preferences as Profile["preferences"] };
  }
  return { displayName: str(raw.displayName, base.displayName),
    practiceSince: str(raw.memberSinceUtc) || base.practiceSince,
    preferences: { ...base.preferences, notifications: {
      priceAlerts: raw.priceAlertNotifications !== false,
      orderUpdates: raw.emailNotifications !== false,
      weeklyDigest: base.preferences.notifications.weeklyDigest,
      community: raw.communityNotifications !== false } } };
}
const list = <T,>(raw: unknown, map: (r: Raw) => T): T[] =>
  Array.isArray(raw) ? raw.map((r) => map(r as Raw)) : [];

export interface OrderRequestInput { symbol: string; side: "buy" | "sell"; amountUsd: number; idempotencyKey: string }
export const api = {
  health: () => getJson<{ status: string }>("/api/v1/health"),
  assets: async (): Promise<Asset[]> => list(await getJson("/api/v1/assets"), normalizeAsset),
  asset: async (symbol: string): Promise<Asset> =>
    normalizeAsset(await getJson(`/api/v1/assets/${encodeURIComponent(symbol)}`)),
  search: async (q: string): Promise<Asset[]> => {
    const raw = await getJson<Raw>(`/api/v1/search?q=${encodeURIComponent(q)}`);
    return list(Array.isArray(raw) ? raw : raw.results, normalizeAsset);
  },
  portfolio: async (): Promise<Portfolio> => normalizePortfolio(await getJson("/api/v1/portfolio")),
  holdings: () => getJson<Portfolio["holdings"]>("/api/v1/holdings"),
  watchlists: async (): Promise<Watchlist[]> => list(await getJson("/api/v1/watchlists"), normalizeWatchlist),
  createWatchlist: (w: Watchlist) => sendJson("/api/v1/watchlists", "POST", { name: w.name, symbols: w.symbols }),
  updateWatchlist: (w: Watchlist) => sendJson(`/api/v1/watchlists/${encodeURIComponent(w.id)}`, "PUT", { name: w.name, symbols: w.symbols }),
  deleteWatchlist: (id: string) => sendJson(`/api/v1/watchlists/${encodeURIComponent(id)}`, "DELETE"),
  orders: async (): Promise<OrderRecord[]> => list(await getJson("/api/v1/orders"), normalizeOrder),
  submitOrder: async (order: OrderRequestInput): Promise<OrderRecord> =>
    normalizeOrder(await sendJson("/api/v1/orders", "POST", order, { "Idempotency-Key": order.idempotencyKey })),
  recurring: async (): Promise<RecurringPlan[]> => list(await getJson("/api/v1/recurring"), normalizeRecurring),
  createRecurring: (p: RecurringPlan) => sendJson("/api/v1/recurring", "POST",
    { symbol: p.symbol, amountUsd: p.amountUsd, frequency: p.frequency, isActive: p.active }),
  updateRecurring: (p: RecurringPlan) => sendJson(`/api/v1/recurring/${encodeURIComponent(p.id)}`, "PUT",
    { symbol: p.symbol, amountUsd: p.amountUsd, frequency: p.frequency, isActive: p.active }),
  deleteRecurring: (id: string) => sendJson(`/api/v1/recurring/${encodeURIComponent(id)}`, "DELETE"),
  alerts: async (): Promise<PriceAlert[]> => list(await getJson("/api/v1/alerts"), normalizeAlert),
  createAlert: (a: PriceAlert) => sendJson("/api/v1/alerts", "POST",
    { symbol: a.symbol, condition: a.condition, targetPrice: a.targetPrice, isActive: a.active }),
  updateAlert: (a: PriceAlert) => sendJson(`/api/v1/alerts/${encodeURIComponent(a.id)}`, "PUT",
    { symbol: a.symbol, condition: a.condition, targetPrice: a.targetPrice, isActive: a.active }),
  deleteAlert: (id: string) => sendJson(`/api/v1/alerts/${encodeURIComponent(id)}`, "DELETE"),
  feed: async (): Promise<CommunityPost[]> => list(await getJson("/api/v1/feed"), normalizePost),
  createPost: (p: CommunityPost) => sendJson("/api/v1/feed", "POST", { author: p.author, body: p.text }),
  deletePost: (id: string) => sendJson(`/api/v1/feed/${encodeURIComponent(id)}`, "DELETE"),
  likePost: (id: string, liked: boolean) => sendJson(`/api/v1/feed/${encodeURIComponent(id)}/like`, liked ? "POST" : "DELETE"),
  commentOnPost: (id: string, comment: CommunityPost["comments"][number]) =>
    sendJson(`/api/v1/feed/${encodeURIComponent(id)}/comments`, "POST", { author: comment.author, body: comment.text }),
  articles: async (): Promise<LearnArticle[]> => {
    const raw = await getJson<unknown>("/api/v1/learn/articles");
    return list(raw, (r) => ({ id: str(r.slug) || str(r.id), title: str(r.title),
      category: str(r.category), minutes: num(r.readingMinutes ?? r.minutes, 3),
      summary: str(r.summary), body: Array.isArray(r.body) ? r.body.filter((b): b is string => typeof b === "string") : [] }));
  },
  glossary: async (): Promise<GlossaryTerm[]> =>
    list(await getJson("/api/v1/learn/glossary"), (r) => ({ term: str(r.term), definition: str(r.definition) })),
  profile: async (): Promise<Profile> => normalizeProfile(await getJson("/api/v1/profile")),
  updatePreferences: (p: Profile["preferences"], displayName?: string) =>
    sendJson("/api/v1/profile/preferences", "PUT", {
      displayName, emailNotifications: p.notifications.orderUpdates,
      priceAlertNotifications: p.notifications.priceAlerts,
      communityNotifications: p.notifications.community, darkMode: true, currency: "USD" }),
  notifications: async (): Promise<AppNotification[]> =>
    list(await getJson("/api/v1/notifications"), normalizeNotification),
};
export function newId(prefix: string): string {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}
