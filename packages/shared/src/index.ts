// Purpose: shared simulated-market contracts used by the web app and
// mirrored by the C# API DTOs (apps/api/Northstar.Api/Dtos/Dtos.cs).
// All companies, prices, posts, and balances are sample data practice
// data. Nothing here connects to a real broker or real money.

export const API_BASE_PATH = "/api/v1" as const;
export const SIMULATED_MODE = "simulated" as const;

/** Practice guardrails mirrored from SimulationOptions defaults. */
export const SIMULATION_LIMITS = {
  maxOrderUsd: 100_000,
  minOrderUsd: 1,
  startingCashUsd: 1_250,
} as const;

export const ASSET_KINDS = ["stock", "etf", "crypto", "bond"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export const ORDER_SIDES = ["buy", "sell"] as const;
export type OrderSide = (typeof ORDER_SIDES)[number];

export const HISTORY_RANGES = ["1W", "1M", "3M", "ALL"] as const;
export type HistoryRange = (typeof HISTORY_RANGES)[number];

export const SEARCH_SORTS = [
  "symbol", "name", "price-asc", "price-desc", "change-desc", "change-asc",
] as const;
export type SearchSort = (typeof SEARCH_SORTS)[number];

export const RECURRING_FREQUENCIES = ["daily", "weekly", "biweekly", "monthly"] as const;
export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export const ALERT_CONDITIONS = ["above", "below"] as const;
export type AlertCondition = (typeof ALERT_CONDITIONS)[number];

export const RISK_TOLERANCES = ["conservative", "moderate", "growth", "aggressive"] as const;
export type RiskTolerance = (typeof RISK_TOLERANCES)[number];

// --- Assets & search -------------------------------------------------------

export interface Asset {
  symbol: string;
  name: string;
  kind: AssetKind;
  category: string;
  price: number; // simulated price in USD
  dayChangePct: number; // simulated
  history: number[]; // simulated closes, oldest first
  blurb: string;
  dividendYieldPct: number; // simulated
  simulatedMarketCapUsd: number;
  riskLevel: string;
  week52Low: number;
  week52High: number;
  isSimulated: true;
}

export interface PricePoint { index: number; close: number; }

export interface AssetHistory {
  symbol: string;
  range: HistoryRange;
  isSimulated: true;
  points: PricePoint[];
  changePct: number;
  high: number;
  low: number;
}

export interface SearchResult {
  query: string;
  category: string | null;
  sort: SearchSort;
  count: number;
  results: Asset[];
  isSimulated: true;
}

// --- Portfolio & orders ------------------------------------------------------

export interface Holding {
  symbol: string;
  name: string;
  shares: number;
  averageCost: number;
  currentPrice: number; // simulated
  marketValue: number;
  costBasis: number;
  unrealizedGainLoss: number;
  unrealizedGainLossPct: number;
  allocationPct: number;
}

export interface Portfolio {
  cash: number; // simulated USD
  holdings: Holding[];
  holdingsValue: number;
  totalValue: number;
  totalCostBasis: number;
  unrealizedGainLoss: number;
  unrealizedGainLossPct: number;
  isSimulated: true;
}

export interface OrderRequest {
  symbol: string;
  side: OrderSide;
  amountUsd: number;
  /** Send as Idempotency-Key header too; retries return the original fill. */
  idempotencyKey: string;
}

export interface OrderResult {
  orderId: string;
  symbol: string;
  side: OrderSide;
  amountUsd: number;
  shares: number;
  price: number; // simulated fill price
  status: "filled-simulated";
  idempotencyKey: string;
  placedAtUtc: string; // ISO 8601
  source: "manual" | "recurring" | string;
  isSimulated: true;
}

// --- Watchlists ---------------------------------------------------------------

export interface Watchlist {
  id: string;
  name: string;
  symbols: string[];
  createdAtUtc: string;
}
export interface CreateWatchlistRequest { name: string; symbols?: string[]; }
export interface UpdateWatchlistRequest { name?: string; symbols?: string[]; }
export interface WatchlistSymbolRequest { symbol: string; }

// --- Recurring investments ------------------------------------------------------

export interface RecurringInvestment {
  id: string;
  symbol: string;
  amountUsd: number;
  frequency: RecurringFrequency;
  isActive: boolean;
  startAtUtc: string;
  nextRunAtUtc: string;
  lastRunAtUtc: string | null;
  executionCount: number;
  isSimulated: true;
}
export interface RecurringRequest {
  symbol: string;
  amountUsd: number;
  frequency: RecurringFrequency;
  startAtUtc?: string;
  isActive?: boolean;
}
export interface RecurringExecutionResult {
  planId: string;
  executed: boolean;
  orderId: string | null;
  error: string | null;
}

// --- Price alerts -----------------------------------------------------------------

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: AlertCondition;
  targetPrice: number;
  currentPrice: number; // simulated
  isActive: boolean;
  isTriggered: boolean;
  createdAtUtc: string;
  triggeredAtUtc: string | null;
  isSimulated: true;
}
export interface AlertRequest {
  symbol: string;
  condition: AlertCondition;
  targetPrice: number;
  isActive?: boolean;
}
export interface AlertEvaluation {
  evaluated: number;
  newlyTriggered: number;
  triggered: PriceAlert[];
  isSimulated: true;
}

// --- Community feed ------------------------------------------------------------------

export interface FeedComment {
  id: string;
  author: string;
  body: string;
  createdAtUtc: string;
}
export interface FeedPost {
  id: string;
  author: string;
  body: string;
  symbol: string | null;
  likeCount: number;
  likedByMe: boolean;
  comments: FeedComment[];
  createdAtUtc: string;
  /** True for seeded practice posts by simulated members. */
  isSimulatedSeed: boolean;
  rankScore: number;
}
export interface CreatePostRequest { author?: string; body: string; symbol?: string; }
export interface CreateCommentRequest { author?: string; body: string; }
export type FeedSort = "ranked" | "recent";

// --- Learn ------------------------------------------------------------------------------

export interface LearnArticleSummary {
  slug: string;
  title: string;
  category: string;
  summary: string;
  readingMinutes: number;
  tags: string[];
}
export interface LearnArticle extends LearnArticleSummary { body: string[]; }
export interface GlossaryTerm { term: string; definition: string; category: string; }

// --- Profile & notifications ---------------------------------------------------------------

export interface Profile {
  displayName: string;
  email: string;
  riskTolerance: RiskTolerance | string;
  goal: string;
  emailNotifications: boolean;
  priceAlertNotifications: boolean;
  communityNotifications: boolean;
  darkMode: boolean;
  currency: "USD";
  memberSinceUtc: string;
  isSimulatedAccount: true;
}
export interface UpdatePreferencesRequest {
  displayName?: string;
  riskTolerance?: RiskTolerance;
  goal?: string;
  emailNotifications?: boolean;
  priceAlertNotifications?: boolean;
  communityNotifications?: boolean;
  darkMode?: boolean;
  currency?: "USD";
}

export type NotificationKind =
  | "orderfilled" | "alerttriggered" | "recurringexecuted"
  | "community" | "system" | "learn" | string;

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  isRead: boolean;
  createdAtUtc: string;
  relatedSymbol: string | null;
}

// --- Health & errors --------------------------------------------------------------------------

export interface Health {
  status: "ok" | string;
  mode: typeof SIMULATED_MODE;
  version: string;
  utcNow: string;
  assetCount: number;
}

/** RFC 9457 problem details returned for every API error. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  traceId?: string;
}
