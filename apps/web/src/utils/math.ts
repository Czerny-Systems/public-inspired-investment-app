// Purpose: pure portfolio/order math, unit-tested. No UI, no fetching.
import type { Asset, Holding, Portfolio, Side } from "../types";
export const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
export const round2 = (n: number): number => Math.round(n * 100) / 100;
export function holdingValue(holding: Holding, assets: Asset[]): number {
  const asset = assets.find((a) => a.symbol === holding.symbol);
  return asset ? holding.shares * asset.price : 0;
}
export function holdingsValue(portfolio: Portfolio, assets: Asset[]): number {
  return portfolio.holdings.reduce((sum, h) => sum + holdingValue(h, assets), 0);
}
export function portfolioValue(portfolio: Portfolio, assets: Asset[]): number {
  return portfolio.cash + holdingsValue(portfolio, assets);
}
export function holdingGain(holding: Holding, assets: Asset[]): { value: number; cost: number; gain: number; gainPct: number } {
  const value = holdingValue(holding, assets);
  const cost = holding.shares * holding.averageCost;
  return { value, cost, gain: value - cost, gainPct: cost ? ((value - cost) / cost) * 100 : 0 };
}
export interface AllocationSlice { label: string; value: number; share: number }
const KIND_LABEL: Record<Asset["kind"], string> = { stock: "Stocks", etf: "ETFs", bond: "Bonds", crypto: "Crypto" };
export function allocation(portfolio: Portfolio, assets: Asset[]): AllocationSlice[] {
  const total = portfolioValue(portfolio, assets);
  const byKind = new Map<string, number>([["Cash", portfolio.cash]]);
  for (const holding of portfolio.holdings) {
    const asset = assets.find((a) => a.symbol === holding.symbol);
    if (!asset) continue;
    const label = KIND_LABEL[asset.kind];
    byKind.set(label, (byKind.get(label) ?? 0) + holdingValue(holding, assets));
  }
  return [...byKind.entries()]
    .filter(([, value]) => value > 0)
    .map(([label, value]) => ({ label, value, share: total ? value / total : 0 }))
    .sort((a, b) => b.value - a.value);
}
export type OrderValidation = { ok: true } | { ok: false; error: string };
export function validateOrder(side: Side, amountUsd: number, portfolio: Portfolio, asset: Asset): OrderValidation {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return { ok: false, error: "Enter an amount greater than $0." };
  if (side === "buy" && amountUsd > portfolio.cash + 0.005) return { ok: false, error: "Amount exceeds available simulated cash." };
  if (side === "sell") {
    const held = portfolio.holdings.find((h) => h.symbol === asset.symbol);
    const heldValue = held ? held.shares * asset.price : 0;
    if (amountUsd > heldValue + 0.005) return { ok: false, error: "Amount exceeds the value you hold in this asset." };
  }
  return { ok: true };
}
export function applyOrder(portfolio: Portfolio, asset: Asset, side: Side, amountUsd: number): Portfolio {
  const shares = amountUsd / asset.price;
  const holdings = portfolio.holdings.map((h) => ({ ...h }));
  const existing = holdings.find((h) => h.symbol === asset.symbol);
  if (side === "buy") {
    if (existing) {
      const totalShares = existing.shares + shares;
      existing.averageCost = (existing.shares * existing.averageCost + amountUsd) / totalShares;
      existing.shares = totalShares;
    } else holdings.push({ symbol: asset.symbol, shares, averageCost: asset.price });
    return { cash: round2(portfolio.cash - amountUsd), holdings };
  }
  if (existing) existing.shares = Math.max(0, existing.shares - shares);
  return { cash: round2(portfolio.cash + amountUsd), holdings: holdings.filter((h) => h.shares > 0.000001) };
}
/** Simulated portfolio value series derived from holdings' price history. */
export function portfolioSeries(portfolio: Portfolio, assets: Asset[]): number[] {
  const length = Math.max(0, ...assets.map((a) => a.history.length));
  if (!length) return [portfolio.cash];
  return Array.from({ length }, (_, i) =>
    round2(portfolio.cash + portfolio.holdings.reduce((sum, h) => {
      const asset = assets.find((a) => a.symbol === h.symbol);
      if (!asset || !asset.history.length) return sum;
      const idx = Math.min(i, asset.history.length - 1);
      return sum + h.shares * asset.history[idx];
    }, 0)));
}
export function seriesChangePct(series: number[]): number {
  if (series.length < 2 || series[0] === 0) return 0;
  return ((series[series.length - 1] - series[0]) / series[0]) * 100;
}
export function alertTriggered(condition: "above" | "below", target: number, price: number): boolean {
  return condition === "above" ? price >= target : price <= target;
}
export function estimatedShares(amountUsd: number, price: number): number {
  return price > 0 && Number.isFinite(amountUsd) ? amountUsd / price : 0;
}
