// Purpose: deterministic simulated seed data for offline/demo mode. Every
// price, person, and post is invented for practice and labelled simulated
// in the UI. The C# API seeds the same catalog and wins when reachable.
import type { Asset, CommunityPost, AppNotification, OrderRecord, Portfolio, PriceAlert, Profile, RecurringPlan, Watchlist } from "../types";

function series(start: number, drift: number, points = 60): number[] {
  const out: number[] = []; let value = start; let seed = Math.round(start * 100) % 997;
  for (let i = 0; i < points; i++) {
    seed = (seed * 37 + 11) % 997;
    const wave = ((seed % 21) - 10) / 1000;
    value = Math.max(1, value * (1 + drift + wave));
    out.push(Math.round(value * 100) / 100);
  }
  return out;
}
function asset(symbol: string, name: string, kind: Asset["kind"], start: number, drift: number, blurb: string): Asset {
  const history = series(start, drift);
  const price = history[history.length - 1]; const prev = history[history.length - 2];
  const category = kind === "stock" ? "Simulated equities" : kind === "etf" ? "Simulated funds"
    : kind === "bond" ? "Simulated bonds" : "Simulated crypto";
  return { symbol, name, kind, price, history, blurb, category,
    dayChangePct: Math.round(((price - prev) / prev) * 10000) / 100,
    dividendYieldPct: kind === "bond" ? 3.4 : kind === "etf" ? 1.8 : kind === "stock" ? 0.9 : 0,
    riskLevel: kind === "crypto" ? "High (simulated)" : kind === "bond" ? "Lower (simulated)" : "Moderate (simulated)",
    week52Low: Math.min(...history), week52High: Math.max(...history),
    simulatedMarketCapUsd: Math.round(price * 42000000) };
}
export const SIMULATED_ASSETS: Asset[] = [
  asset("NOVA", "Nova Semiconductor", "stock", 118, 0.004, "Fictional chip designer used for practice orders."),
  asset("ATLS", "Atlas Cloud Systems", "stock", 84, 0.002, "Fictional cloud infrastructure company."),
  asset("GRDN", "Garden Grocers", "stock", 46, 0.001, "Fictional regional grocery chain."),
  asset("SOLR", "Solara Energy", "stock", 62, -0.001, "Fictional solar installer and battery maker."),
  asset("ORBT", "Orbital Dynamics", "stock", 210, 0.003, "Fictional satellite and launch services firm."),
  asset("WAVE", "Wavefront Health", "stock", 54, -0.002, "Fictional digital health platform."),
  asset("HBRW", "Harbor & Vine Hospitality", "stock", 38, 0.0006, "Fictional hotel group for hospitality practice."),
  asset("FRGT", "Freightline Logistics", "stock", 71, 0.0014, "Fictional shipping and warehousing operator."),
  asset("BNDX", "Northstar Bond Index", "bond", 98, 0.0002, "Simulated broad bond index fund."),
  asset("MKTX", "Northstar Total Market", "etf", 240, 0.0015, "Simulated total-market index ETF."),
  asset("DIVX", "Northstar Dividend", "etf", 76, 0.0008, "Simulated dividend-focused ETF."),
  asset("GRWX", "Northstar Growth", "etf", 132, 0.0022, "Simulated growth-company ETF."),
  asset("COIN", "Comet Coin", "crypto", 3200, 0.006, "Fictional crypto asset, simulated prices only."),
  asset("LUMN", "Lumen Token", "crypto", 148, -0.003, "Fictional crypto asset, simulated prices only."),
];
export const DEMO_PORTFOLIO: Portfolio = {
  cash: 1250,
  holdings: [
    { symbol: "MKTX", shares: 4.25, averageCost: 221.4 },
    { symbol: "NOVA", shares: 6.5, averageCost: 104.2 },
    { symbol: "BNDX", shares: 8, averageCost: 97.1 },
    { symbol: "DIVX", shares: 3.75, averageCost: 71.9 },
  ],
};
const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const daysAhead = (d: number) => new Date(Date.now() + d * 86400000).toISOString();
export const SEED_WATCHLISTS: Watchlist[] = [
  { id: "wl-main", name: "Watching", symbols: ["ORBT", "SOLR", "COIN", "ATLS"], createdAt: daysAgo(21) },
  { id: "wl-ideas", name: "Long-term ideas", symbols: ["MKTX", "BNDX", "GRDN"], createdAt: daysAgo(9) },
];
export const SEED_ORDERS: OrderRecord[] = [
  { id: "ord-seed-1", symbol: "MKTX", side: "buy", amountUsd: 940.95, shares: 4.25, price: 221.4, status: "filled-simulated", createdAt: daysAgo(18), source: "demo", idempotencyKey: "seed-1" },
  { id: "ord-seed-2", symbol: "NOVA", side: "buy", amountUsd: 677.3, shares: 6.5, price: 104.2, status: "filled-simulated", createdAt: daysAgo(12), source: "demo", idempotencyKey: "seed-2" },
  { id: "ord-seed-3", symbol: "BNDX", side: "buy", amountUsd: 776.8, shares: 8, price: 97.1, status: "filled-simulated", createdAt: daysAgo(7), source: "demo", idempotencyKey: "seed-3" },
];
export const SEED_RECURRING: RecurringPlan[] = [
  { id: "rec-seed-1", symbol: "MKTX", amountUsd: 50, frequency: "weekly", nextDate: daysAhead(3), active: true, createdAt: daysAgo(14) },
  { id: "rec-seed-2", symbol: "BNDX", amountUsd: 25, frequency: "monthly", nextDate: daysAhead(11), active: true, createdAt: daysAgo(14) },
];
export const SEED_ALERTS: PriceAlert[] = [
  { id: "al-seed-1", symbol: "ORBT", condition: "below", targetPrice: 200, active: true, createdAt: daysAgo(4) },
];
export const SEED_POSTS: CommunityPost[] = [
  { id: "post-1", author: "Practice feed", handle: "@northstar-practice", simulated: true, createdAt: daysAgo(1), likes: 12, liked: false,
    text: "Fractional shares let you start with any dollar amount. In this practice app every order is simulated, so use it to rehearse the decision, not to chase a number.",
    comments: [{ id: "c1", author: "Demo learner", text: "Tried a $10 practice buy today. The two-step confirm made me actually read the review screen.", createdAt: daysAgo(1) }] },
  { id: "post-2", author: "Northstar notes", handle: "@northstar-notes", simulated: true, createdAt: daysAgo(2), likes: 8, liked: false,
    text: "Allocation matters more than picking winners. Open Portfolio and check how cash, stocks, ETFs, and bonds balance each other before adding anything new.", comments: [] },
  { id: "post-3", author: "Practice feed", handle: "@northstar-practice", simulated: true, createdAt: daysAgo(3), likes: 5, liked: false,
    text: "A watchlist is a decision queue, not a shopping cart. Star an asset, write down why, and revisit it with fresh eyes next week.", comments: [] },
];
export const SEED_NOTIFICATIONS: AppNotification[] = [
  { id: "n1", title: "Welcome to practice mode", body: "All balances, prices, and orders in Northstar Invest are simulated. No real money moves here.", createdAt: daysAgo(1), read: false },
  { id: "n2", title: "Recurring plan scheduled", body: "Your simulated weekly MKTX plan is active. Pause or edit it any time in Recurring.", createdAt: daysAgo(2), read: true },
];
export const DEFAULT_PROFILE: Profile = {
  displayName: "Practice Investor",
  practiceSince: daysAgo(30),
  preferences: {
    notifications: { priceAlerts: true, orderUpdates: true, weeklyDigest: false, community: true },
    appearance: { compactRows: false, glassIntensity: "standard", reduceMotion: false },
    investing: { defaultOrderAmount: 25, confirmBeforeTrade: true },
  },
};
export const HOME_NOTES = [
  { title: "Rehearse, then decide", body: "Place a simulated order, read the review sheet, and ask what would have to be true for this to be a good decision with real money." },
  { title: "Cash is a position", body: "Uninvested simulated cash is part of your allocation. The donut on Portfolio includes it on purpose." },
];
