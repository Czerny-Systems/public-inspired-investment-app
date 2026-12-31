// Purpose: app-wide state. Loads from the practice API when reachable and
// falls back to labelled simulated demo data otherwise. User-created
// practice state (watchlists, orders, plans, alerts, posts, preferences,
// onboarding) persists on-device and syncs quietly to the API.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppNotification, Asset, CommunityPost, OrderRecord, Portfolio, PriceAlert, Profile, RecurringPlan, Side, Source, Watchlist } from "../types";
import { DEFAULT_PROFILE, DEMO_PORTFOLIO, SEED_ALERTS, SEED_NOTIFICATIONS, SEED_ORDERS, SEED_POSTS, SEED_RECURRING, SEED_WATCHLISTS, SIMULATED_ASSETS } from "../data/seed";
import { api, newId, syncQuietly } from "../services/api";
import { loadJson, removeKey, saveJson } from "../services/storage";
import { applyOrder, validateOrder } from "../utils/math";
import { isoNow, nextRunDate } from "../utils/dates";
import { addComment, normalizeWatchlists, removeById, toggleLike, toggleSymbolInList, upsertById } from "./logic";

const STORE_KEY = "northstar-invest.v2";
export interface Toast { id: string; title: string; body?: string; tone: "success" | "info" | "error" }
interface Persisted {
  portfolio: Portfolio; watchlists: Watchlist[]; orders: OrderRecord[];
  recurring: RecurringPlan[]; alerts: PriceAlert[]; posts: CommunityPost[];
  profile: Profile; notifications: AppNotification[]; onboardingDone: boolean;
}
const seedPersisted = (): Persisted => structuredClone({
  portfolio: DEMO_PORTFOLIO, watchlists: SEED_WATCHLISTS, orders: SEED_ORDERS,
  recurring: SEED_RECURRING, alerts: SEED_ALERTS, posts: SEED_POSTS,
  profile: DEFAULT_PROFILE, notifications: SEED_NOTIFICATIONS, onboardingDone: false,
});

export interface AppContextValue {
  loading: boolean; source: Source; assets: Asset[]; portfolio: Portfolio;
  watchlists: Watchlist[]; orders: OrderRecord[]; recurring: RecurringPlan[];
  alerts: PriceAlert[]; posts: CommunityPost[]; profile: Profile;
  notifications: AppNotification[]; onboardingDone: boolean; toasts: Toast[];
  assetBySymbol: (symbol: string) => Asset | undefined;
  toast: (title: string, body?: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: string) => void;
  placeOrder: (asset: Asset, side: Side, amountUsd: number) => Promise<OrderRecord>;
  createWatchlist: (name: string) => Watchlist;
  renameWatchlist: (id: string, name: string) => void;
  deleteWatchlist: (id: string) => void;
  toggleWatch: (listId: string, symbol: string) => void;
  saveRecurring: (plan: Omit<RecurringPlan, "id" | "createdAt" | "nextDate"> & { id?: string }) => void;
  deleteRecurring: (id: string) => void;
  saveAlert: (alert: Omit<PriceAlert, "id" | "createdAt"> & { id?: string }) => void;
  deleteAlert: (id: string) => void;
  createPost: (text: string) => void;
  deletePost: (id: string) => void;
  likePost: (id: string) => void;
  commentPost: (id: string, text: string) => void;
  updateProfile: (profile: Profile) => void;
  markNotificationsRead: () => void;
  completeOnboarding: () => void;
  resetPracticeData: () => void;
}
const Ctx = createContext<AppContextValue | null>(null);
export function useApp(): AppContextValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<Persisted>(() => ({ ...seedPersisted(), ...loadJson(STORE_KEY, {}) }));
  const [assets, setAssets] = useState<Asset[]>(SIMULATED_ASSETS);
  const [source, setSource] = useState<Source>("demo");
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    saveJson(STORE_KEY, persisted);
  }, [persisted]);

  // Initial load: API wins where it answers; every failure keeps labelled
  // simulated demo data. Assets decide the displayed source.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [assetsRes, portfolioRes, watchRes, ordersRes, recRes, alertRes, feedRes, profileRes, notifRes] =
        await Promise.allSettled([api.assets(), api.portfolio(), api.watchlists(), api.orders(),
          api.recurring(), api.alerts(), api.feed(), api.profile(), api.notifications()]);
      if (cancelled) return;
      if (assetsRes.status === "fulfilled" && Array.isArray(assetsRes.value) && assetsRes.value.length) {
        setAssets(assetsRes.value); setSource("api");
        setPersisted((prev) => ({
          ...prev,
          portfolio: portfolioRes.status === "fulfilled" && portfolioRes.value?.holdings ? portfolioRes.value : prev.portfolio,
          watchlists: watchRes.status === "fulfilled" ? normalizeWatchlists(watchRes.value, prev.watchlists) : prev.watchlists,
          orders: ordersRes.status === "fulfilled" && Array.isArray(ordersRes.value) && ordersRes.value.length ? ordersRes.value : prev.orders,
          recurring: recRes.status === "fulfilled" && Array.isArray(recRes.value) && recRes.value.length ? recRes.value : prev.recurring,
          alerts: alertRes.status === "fulfilled" && Array.isArray(alertRes.value) && alertRes.value.length ? alertRes.value : prev.alerts,
          posts: feedRes.status === "fulfilled" && Array.isArray(feedRes.value) && feedRes.value.length ? feedRes.value : prev.posts,
          profile: profileRes.status === "fulfilled" && profileRes.value?.preferences ? profileRes.value : prev.profile,
          notifications: notifRes.status === "fulfilled" && Array.isArray(notifRes.value) && notifRes.value.length ? notifRes.value : prev.notifications,
        }));
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const toast = useCallback((title: string, body?: string, tone: Toast["tone"] = "success") => {
    const id = newId("toast");
    setToasts((prev) => [...prev.slice(-3), { id, title, body, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5200);
  }, []);
  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const patch = useCallback((partial: Partial<Persisted>) =>
    setPersisted((prev) => ({ ...prev, ...partial })), []);

  const placeOrder = useCallback(async (asset: Asset, side: Side, amountUsd: number): Promise<OrderRecord> => {
    const check = validateOrder(side, amountUsd, persisted.portfolio, asset);
    if (!check.ok) throw new Error(check.error);
    const idempotencyKey = newId("order");
    let record: OrderRecord = {
      id: newId("ord"), symbol: asset.symbol, side, amountUsd,
      shares: amountUsd / asset.price, price: asset.price,
      status: "filled-simulated", createdAt: isoNow(), source: "demo", idempotencyKey,
    };
    try {
      const result = await api.submitOrder({ symbol: asset.symbol, side, amountUsd, idempotencyKey });
      record = { ...record, id: result.id || record.id, shares: result.shares || record.shares,
        price: result.price || record.price, source: "api" };
      setSource("api");
    } catch {
      // Offline/demo fallback: simulated fill, labelled as demo in Orders.
      setSource((prev) => prev);
    }
    setPersisted((prev) => ({
      ...prev,
      portfolio: applyOrder(prev.portfolio, asset, side, amountUsd),
      orders: [record, ...prev.orders],
      notifications: prev.profile.preferences.notifications.orderUpdates
        ? [{ id: newId("n"), title: "Simulated order filled", body: `${side === "buy" ? "Bought" : "Sold"} ${record.shares.toFixed(4)} ${asset.symbol} for practice.`, createdAt: isoNow(), read: false }, ...prev.notifications]
        : prev.notifications,
    }));
    return record;
  }, [persisted.portfolio]);

  const value = useMemo<AppContextValue>(() => ({
    loading, source, assets, toasts, toast, dismissToast,
    portfolio: persisted.portfolio, watchlists: persisted.watchlists, orders: persisted.orders,
    recurring: persisted.recurring, alerts: persisted.alerts, posts: persisted.posts,
    profile: persisted.profile, notifications: persisted.notifications,
    onboardingDone: persisted.onboardingDone,
    assetBySymbol: (symbol) => assets.find((a) => a.symbol === symbol.toUpperCase()),
    placeOrder,
    createWatchlist: (name) => {
      const list: Watchlist = { id: newId("wl"), name: name.trim() || "New list", symbols: [], createdAt: isoNow() };
      patch({ watchlists: [...persisted.watchlists, list] }); syncQuietly(api.createWatchlist(list));
      return list;
    },
    renameWatchlist: (id, name) => {
      const next = persisted.watchlists.map((l) => (l.id === id ? { ...l, name: name.trim() || l.name } : l));
      patch({ watchlists: next });
      const changed = next.find((l) => l.id === id); if (changed) syncQuietly(api.updateWatchlist(changed));
    },
    deleteWatchlist: (id) => { patch({ watchlists: removeById(persisted.watchlists, id) }); syncQuietly(api.deleteWatchlist(id)); },
    toggleWatch: (listId, symbol) => {
      const next = persisted.watchlists.map((l) => (l.id === listId ? toggleSymbolInList(l, symbol) : l));
      patch({ watchlists: next });
      const changed = next.find((l) => l.id === listId); if (changed) syncQuietly(api.updateWatchlist(changed));
    },
    saveRecurring: (input) => {
      const existing = input.id ? persisted.recurring.find((p) => p.id === input.id) : undefined;
      const plan: RecurringPlan = {
        id: input.id ?? newId("rec"), symbol: input.symbol, amountUsd: input.amountUsd,
        frequency: input.frequency, active: input.active,
        nextDate: existing && existing.frequency === input.frequency ? existing.nextDate : nextRunDate(input.frequency),
        createdAt: existing?.createdAt ?? isoNow(),
      };
      patch({ recurring: upsertById(persisted.recurring, plan) });
      syncQuietly(existing ? api.updateRecurring(plan) : api.createRecurring(plan));
    },
    deleteRecurring: (id) => { patch({ recurring: removeById(persisted.recurring, id) }); syncQuietly(api.deleteRecurring(id)); },
    saveAlert: (input) => {
      const existing = input.id ? persisted.alerts.find((a) => a.id === input.id) : undefined;
      const alert: PriceAlert = { ...input, id: input.id ?? newId("al"), createdAt: existing?.createdAt ?? isoNow() };
      patch({ alerts: upsertById(persisted.alerts, alert) });
      syncQuietly(existing ? api.updateAlert(alert) : api.createAlert(alert));
    },
    deleteAlert: (id) => { patch({ alerts: removeById(persisted.alerts, id) }); syncQuietly(api.deleteAlert(id)); },
    createPost: (text) => {
      const post: CommunityPost = { id: newId("post"), author: persisted.profile.displayName, handle: "@practice-investor",
        text: text.trim(), createdAt: isoNow(), likes: 0, liked: false, comments: [], simulated: true };
      patch({ posts: [post, ...persisted.posts] }); syncQuietly(api.createPost(post));
    },
    deletePost: (id) => { patch({ posts: removeById(persisted.posts, id) }); syncQuietly(api.deletePost(id)); },
    likePost: (id) => {
      const target = persisted.posts.find((p) => p.id === id);
      patch({ posts: toggleLike(persisted.posts, id) });
      if (target) syncQuietly(api.likePost(id, !target.liked));
    },
    commentPost: (id, text) => {
      const comment = { id: newId("c"), author: persisted.profile.displayName, text: text.trim(), createdAt: isoNow() };
      patch({ posts: addComment(persisted.posts, id, comment) });
      syncQuietly(api.commentOnPost(id, comment));
    },
    updateProfile: (profile) => { patch({ profile }); syncQuietly(api.updatePreferences(profile.preferences, profile.displayName)); },
    markNotificationsRead: () => patch({ notifications: persisted.notifications.map((n) => ({ ...n, read: true })) }),
    completeOnboarding: () => patch({ onboardingDone: true }),
    resetPracticeData: () => { removeKey(STORE_KEY); setPersisted({ ...seedPersisted(), onboardingDone: true }); },
  }), [loading, source, assets, toasts, toast, dismissToast, persisted, patch, placeOrder]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
