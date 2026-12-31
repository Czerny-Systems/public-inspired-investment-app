// Purpose: typed client for the versioned C# API (/api/v1). When the API
// is unreachable the app falls back to clearly labelled simulated demo
// data; it never pretends demo data came from the backend.
import type { Asset, OrderRequest, OrderResult, Portfolio } from "../../../packages/shared/src/index";
import { DEMO_PORTFOLIO, DEMO_WATCHLIST, SIMULATED_ASSETS } from "./data";

export interface AppState {
  assets: Asset[];
  portfolio: Portfolio;
  watchlist: string[];
  source: "api" | "demo";
}

// Production: set VITE_API_BASE to the deployed API origin (see
// .env.example). Local dev leaves it empty and Vite proxies /api.
const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/$/, "");
const REQUEST_TIMEOUT_MS = 8000;

async function fetchWithTimeout(path: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE}${path}`, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetchWithTimeout(path);
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return (await res.json()) as T;
}

export async function loadState(): Promise<AppState> {
  try {
    const [assets, portfolio, watchlist] = await Promise.all([
      getJson<Asset[]>("/api/v1/assets"),
      getJson<Portfolio>("/api/v1/portfolio"),
      getJson<string[]>("/api/v1/watchlist"),
    ]);
    return { assets, portfolio, watchlist, source: "api" };
  } catch {
    return {
      assets: SIMULATED_ASSETS,
      portfolio: structuredClone(DEMO_PORTFOLIO),
      watchlist: [...DEMO_WATCHLIST],
      source: "demo",
    };
  }
}

export async function submitOrder(order: OrderRequest): Promise<OrderResult> {
  const res = await fetchWithTimeout("/api/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": order.idempotencyKey },
    body: JSON.stringify(order),
  });
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    throw new Error(problem?.detail ?? `Order rejected (${res.status}).`);
  }
  return (await res.json()) as OrderResult;
}

export async function toggleWatchlist(symbol: string, watched: boolean): Promise<void> {
  await fetchWithTimeout(`/api/v1/watchlist/${symbol}`, {
    method: watched ? "PUT" : "DELETE",
  }).catch(() => undefined); // demo mode keeps watchlist in local state
}
