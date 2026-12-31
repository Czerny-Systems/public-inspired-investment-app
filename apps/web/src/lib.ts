// Purpose: pure money/portfolio math, unit-tested in lib.test.ts.
import type { Asset, Holding, Portfolio } from "../../../packages/shared/src/index";

export const money = (n: number): string =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export const pct = (n: number): string => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

export function holdingValue(holding: Holding, assets: Asset[]): number {
  const asset = assets.find((a) => a.symbol === holding.symbol);
  return asset ? holding.shares * asset.price : 0;
}

export function portfolioValue(portfolio: Portfolio, assets: Asset[]): number {
  return portfolio.cash +
    portfolio.holdings.reduce((sum, h) => sum + holdingValue(h, assets), 0);
}

export interface AllocationSlice { label: string; value: number; share: number }

export function allocation(portfolio: Portfolio, assets: Asset[]): AllocationSlice[] {
  const total = portfolioValue(portfolio, assets);
  const byKind = new Map<string, number>([["Cash", portfolio.cash]]);
  for (const holding of portfolio.holdings) {
    const asset = assets.find((a) => a.symbol === holding.symbol);
    if (!asset) continue;
    const label = asset.kind === "etf" ? "ETFs" : asset.kind === "bond" ? "Bonds"
      : asset.kind === "crypto" ? "Crypto" : "Stocks";
    byKind.set(label, (byKind.get(label) ?? 0) + holdingValue(holding, assets));
  }
  return [...byKind.entries()]
    .map(([label, value]) => ({ label, value, share: total ? value / total : 0 }))
    .sort((a, b) => b.value - a.value);
}

export type OrderValidation = { ok: true } | { ok: false; error: string };

export function validateOrder(
  side: "buy" | "sell", amountUsd: number,
  portfolio: Portfolio, asset: Asset,
): OrderValidation {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0)
    return { ok: false, error: "Enter an amount greater than $0." };
  if (side === "buy" && amountUsd > portfolio.cash)
    return { ok: false, error: "Amount exceeds available simulated cash." };
  if (side === "sell") {
    const held = portfolio.holdings.find((h) => h.symbol === asset.symbol);
    const heldValue = held ? held.shares * asset.price : 0;
    if (amountUsd > heldValue + 0.005)
      return { ok: false, error: "Amount exceeds the value you hold in this asset." };
  }
  return { ok: true };
}

export function applyOrder(
  portfolio: Portfolio, asset: Asset, side: "buy" | "sell", amountUsd: number,
): Portfolio {
  const shares = amountUsd / asset.price;
  const holdings = portfolio.holdings.map((h) => ({ ...h }));
  const existing = holdings.find((h) => h.symbol === asset.symbol);
  if (side === "buy") {
    if (existing) {
      const totalShares = existing.shares + shares;
      existing.averageCost =
        (existing.shares * existing.averageCost + amountUsd) / totalShares;
      existing.shares = totalShares;
    } else {
      holdings.push({ symbol: asset.symbol, shares, averageCost: asset.price });
    }
    return { cash: portfolio.cash - amountUsd, holdings };
  }
  if (existing) existing.shares = Math.max(0, existing.shares - shares);
  return {
    cash: portfolio.cash + amountUsd,
    holdings: holdings.filter((h) => h.shares > 0.000001),
  };
}

/** Case-insensitive catalog search across symbol, name, and kind. */
export function searchAssets(assets: Asset[], query: string): Asset[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return assets;
  return assets.filter((a) =>
    `${a.symbol} ${a.name} ${a.kind}`.toLowerCase().includes(needle));
}

/** Parses a user-typed dollar amount; NaN for anything unusable. */
export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[$,\s]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
}
