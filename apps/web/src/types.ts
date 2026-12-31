// Purpose: domain types for Northstar Invest. Market types come from the
// shared package (mirrored by the C# API); the rest are frontend domain
// models for simulated practice features. Nothing here is real money.
export type AssetKind = "stock" | "etf" | "crypto" | "bond";
export interface Asset {
  symbol: string; name: string; kind: AssetKind; price: number;
  dayChangePct: number; history: number[]; blurb: string;
  category?: string; dividendYieldPct?: number; riskLevel?: string;
  week52Low?: number; week52High?: number; simulatedMarketCapUsd?: number;
}
export interface Holding { symbol: string; shares: number; averageCost: number }
export interface Portfolio { cash: number; holdings: Holding[] }
export type Side = "buy" | "sell";
export type Source = "api" | "demo";
export interface Watchlist { id: string; name: string; symbols: string[]; createdAt: string }
export interface OrderRecord { id: string; symbol: string; side: Side; amountUsd: number; shares: number; price: number; status: "filled-simulated"; createdAt: string; source: Source; idempotencyKey: string }
export type Frequency = "daily" | "weekly" | "biweekly" | "monthly";
export interface RecurringPlan { id: string; symbol: string; amountUsd: number; frequency: Frequency; nextDate: string; active: boolean; createdAt: string }
export interface PriceAlert { id: string; symbol: string; condition: "above" | "below"; targetPrice: number; active: boolean; createdAt: string }
export interface PostComment { id: string; author: string; text: string; createdAt: string }
export interface CommunityPost { id: string; author: string; handle: string; text: string; createdAt: string; likes: number; liked: boolean; comments: PostComment[]; simulated: true }
export interface AppNotification { id: string; title: string; body: string; createdAt: string; read: boolean }
export interface Preferences {
  notifications: { priceAlerts: boolean; orderUpdates: boolean; weeklyDigest: boolean; community: boolean };
  appearance: { compactRows: boolean; glassIntensity: "subtle" | "standard" | "vivid"; reduceMotion: boolean };
  investing: { defaultOrderAmount: number; confirmBeforeTrade: boolean };
}
export interface Profile { displayName: string; practiceSince: string; preferences: Preferences }
export interface LearnArticle { id: string; title: string; category: string; minutes: number; summary: string; body: string[] }
export interface GlossaryTerm { term: string; definition: string }
export interface Route { name: string; param?: string }
