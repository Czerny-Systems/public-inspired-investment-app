// Purpose: portfolio/order math tests.
import { describe, expect, it } from "vitest";
import { allocation, alertTriggered, applyOrder, estimatedShares, holdingGain, portfolioSeries, portfolioValue, seriesChangePct, validateOrder } from "./math";
import type { Asset, Portfolio } from "../types";
const asset = (symbol: string, price: number, kind: Asset["kind"] = "stock"): Asset =>
  ({ symbol, name: symbol, kind, price, dayChangePct: 0, history: [price - 10, price - 5, price], blurb: "" });
const assets = [asset("AAA", 100), asset("BBB", 50, "etf"), asset("CCC", 10, "bond")];
const portfolio: Portfolio = { cash: 500, holdings: [{ symbol: "AAA", shares: 2, averageCost: 80 }] };

describe("portfolio math", () => {
  it("values cash plus holdings", () => expect(portfolioValue(portfolio, assets)).toBe(700));
  it("computes holding gain and percent", () => {
    const g = holdingGain(portfolio.holdings[0], assets);
    expect(g.value).toBe(200); expect(g.gain).toBe(40); expect(g.gainPct).toBeCloseTo(25);
  });
  it("allocation shares sum to 1 and include cash", () => {
    const slices = allocation(portfolio, assets);
    expect(slices.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
    expect(slices.find((s) => s.label === "Cash")?.value).toBe(500);
    expect(slices.find((s) => s.label === "Stocks")?.value).toBe(200);
  });
  it("portfolio series tracks history length", () => {
    const series = portfolioSeries(portfolio, assets);
    expect(series).toHaveLength(3); expect(series[2]).toBe(700);
  });
  it("series change percent", () => {
    expect(seriesChangePct([100, 110])).toBeCloseTo(10);
    expect(seriesChangePct([100])).toBe(0);
  });
});
describe("order validation and application", () => {
  it("rejects zero and negative amounts", () => {
    expect(validateOrder("buy", 0, portfolio, assets[0]).ok).toBe(false);
    expect(validateOrder("buy", -5, portfolio, assets[0]).ok).toBe(false);
    expect(validateOrder("buy", NaN, portfolio, assets[0]).ok).toBe(false);
  });
  it("rejects buys above cash and sells above holdings", () => {
    expect(validateOrder("buy", 501, portfolio, assets[0]).ok).toBe(false);
    expect(validateOrder("sell", 201, portfolio, assets[0]).ok).toBe(false);
    expect(validateOrder("sell", 200, portfolio, assets[0]).ok).toBe(true);
  });
  it("buy updates cash, shares, and average cost", () => {
    const next = applyOrder(portfolio, assets[0], "buy", 100);
    expect(next.cash).toBe(400);
    expect(next.holdings[0].shares).toBe(3);
    expect(next.holdings[0].averageCost).toBeCloseTo((160 + 100) / 3);
  });
  it("buying a new asset creates a holding", () => {
    const next = applyOrder(portfolio, assets[1], "buy", 100);
    expect(next.holdings.find((h) => h.symbol === "BBB")?.shares).toBe(2);
  });
  it("selling everything removes the holding and adds cash", () => {
    const next = applyOrder(portfolio, assets[0], "sell", 200);
    expect(next.cash).toBe(700); expect(next.holdings).toHaveLength(0);
  });
  it("estimated shares and alert triggers", () => {
    expect(estimatedShares(50, 25)).toBe(2);
    expect(estimatedShares(50, 0)).toBe(0);
    expect(alertTriggered("above", 100, 100)).toBe(true);
    expect(alertTriggered("below", 100, 101)).toBe(false);
  });
});
