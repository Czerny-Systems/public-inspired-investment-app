export declare const API_BASE_PATH: "/api/v1";
export declare const SIMULATED_MODE: "simulated";
/** Practice guardrails mirrored from SimulationOptions defaults. */
export declare const SIMULATION_LIMITS: {
    readonly maxOrderUsd: 100000;
    readonly minOrderUsd: 1;
    readonly startingCashUsd: 1250;
};
export declare const ASSET_KINDS: readonly ["stock", "etf", "crypto", "bond"];
export type AssetKind = (typeof ASSET_KINDS)[number];
export declare const ORDER_SIDES: readonly ["buy", "sell"];
export type OrderSide = (typeof ORDER_SIDES)[number];
export declare const HISTORY_RANGES: readonly ["1W", "1M", "3M", "ALL"];
export type HistoryRange = (typeof HISTORY_RANGES)[number];
export declare const SEARCH_SORTS: readonly ["symbol", "name", "price-asc", "price-desc", "change-desc", "change-asc"];
export type SearchSort = (typeof SEARCH_SORTS)[number];
export declare const RECURRING_FREQUENCIES: readonly ["daily", "weekly", "biweekly", "monthly"];
export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];
export declare const ALERT_CONDITIONS: readonly ["above", "below"];
export type AlertCondition = (typeof ALERT_CONDITIONS)[number];
export declare const RISK_TOLERANCES: readonly ["conservative", "moderate", "growth", "aggressive"];
export type RiskTolerance = (typeof RISK_TOLERANCES)[number];
export interface Asset {
    symbol: string;
    name: string;
    kind: AssetKind;
    category: string;
    price: number;
    dayChangePct: number;
    history: number[];
    blurb: string;
    dividendYieldPct: number;
    simulatedMarketCapUsd: number;
    riskLevel: string;
    week52Low: number;
    week52High: number;
    isSimulated: true;
}
export interface PricePoint {
    index: number;
    close: number;
}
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
export interface Holding {
    symbol: string;
    name: string;
    shares: number;
    averageCost: number;
    currentPrice: number;
    marketValue: number;
    costBasis: number;
    unrealizedGainLoss: number;
    unrealizedGainLossPct: number;
    allocationPct: number;
}
export interface Portfolio {
    cash: number;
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
    price: number;
    status: "filled-simulated";
    idempotencyKey: string;
    placedAtUtc: string;
    source: "manual" | "recurring" | string;
    isSimulated: true;
}
export interface Watchlist {
    id: string;
    name: string;
    symbols: string[];
    createdAtUtc: string;
}
export interface CreateWatchlistRequest {
    name: string;
    symbols?: string[];
}
export interface UpdateWatchlistRequest {
    name?: string;
    symbols?: string[];
}
export interface WatchlistSymbolRequest {
    symbol: string;
}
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
export interface PriceAlert {
    id: string;
    symbol: string;
    condition: AlertCondition;
    targetPrice: number;
    currentPrice: number;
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
export interface CreatePostRequest {
    author?: string;
    body: string;
    symbol?: string;
}
export interface CreateCommentRequest {
    author?: string;
    body: string;
}
export type FeedSort = "ranked" | "recent";
export interface LearnArticleSummary {
    slug: string;
    title: string;
    category: string;
    summary: string;
    readingMinutes: number;
    tags: string[];
}
export interface LearnArticle extends LearnArticleSummary {
    body: string[];
}
export interface GlossaryTerm {
    term: string;
    definition: string;
    category: string;
}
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
export type NotificationKind = "orderfilled" | "alerttriggered" | "recurringexecuted" | "community" | "system" | "learn" | string;
export interface AppNotification {
    id: string;
    kind: NotificationKind;
    title: string;
    body: string;
    isRead: boolean;
    createdAtUtc: string;
    relatedSymbol: string | null;
}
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
