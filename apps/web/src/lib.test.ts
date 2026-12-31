// Purpose: unit tests for portfolio math and order validation.
import { describe, expect, it } from "vitest";
import { allocation, applyOrder, portfolioValue, validateOrder } from "./lib";
import { DEMO_PORTFOLIO, SIMULATED_ASSETS } from "./data";

const nova = SIMULATED_ASSETS.find((a) => a.symbol === "NOVA")!;

describe("portfolio math", () => {
  it("values cash plus holdings", () => {
    expect(portfolioValue(DEMO_PORTFOLIO, SIMULATED_ASSETS)).toBeGreaterThan(DEMO_PORTFOLIO.cash);
  });
  it("allocation shares sum to 1", () => {
    const total = allocation(DEMO_PORTFOLIO, SIMULATED_ASSETS)
      .reduce((sum, s) => sum + s.share, 0);
    expect(total).toBeCloseTo(1, 6);
  });
});

describe("order validation", () => {
  it("rejects buys above cash", () => {
    expect(validateOrder("buy", 999999, DEMO_PORTFOLIO, nova).ok).toBe(false);
  });
  it("rejects sells above held value", () => {
    expect(validateOrder("sell", 999999, DEMO_PORTFOLIO, nova).ok).toBe(false);
  });
  it("accepts a small fractional buy", () => {
    expect(validateOrder("buy", 25, DEMO_PORTFOLIO, nova).ok).toBe(true);
  });
});

describe("applyOrder", () => {
  it("buying moves cash into shares and keeps total value", () => {
    const before = portfolioValue(DEMO_PORTFOLIO, SIMULATED_ASSETS);
    const after = applyOrder(DEMO_PORTFOLIO, nova, "buy", 100);
    expect(after.cash).toBeCloseTo(DEMO_PORTFOLIO.cash - 100, 6);
    expect(portfolioValue(after, SIMULATED_ASSETS)).toBeCloseTo(before, 4);
  });
});

import { money, parseAmount, pct, searchAssets } from "./lib";

describe("search", () => {
  it("matches symbol, name, and kind case-insensitively", () => {
    expect(searchAssets(SIMULATED_ASSETS, "nova").map((a) => a.symbol)).toEqual(["NOVA"]);
    expect(searchAssets(SIMULATED_ASSETS, "ETF").length).toBeGreaterThan(0);
    expect(searchAssets(SIMULATED_ASSETS, "  ")).toHaveLength(SIMULATED_ASSETS.length);
    expect(searchAssets(SIMULATED_ASSETS, "no-such-asset")).toEqual([]);
  });
});

describe("formatting and parsing", () => {
  it("formats money and signed percent", () => {
    expect(money(1250)).toBe("$1,250.00");
    expect(pct(1.5)).toBe("+1.50%");
    expect(pct(-2)).toBe("-2.00%");
  });
  it("parses typed dollar amounts and rejects junk", () => {
    expect(parseAmount("$1,250.50")).toBe(1250.5);
    expect(parseAmount("")).toBeNaN();
    expect(parseAmount("abc")).toBeNaN();
  });
});

describe("order validation edges", () => {
  it("rejects zero, negative, and NaN amounts", () => {
    expect(validateOrder("buy", 0, DEMO_PORTFOLIO, nova).ok).toBe(false);
    expect(validateOrder("buy", -5, DEMO_PORTFOLIO, nova).ok).toBe(false);
    expect(validateOrder("buy", NaN, DEMO_PORTFOLIO, nova).ok).toBe(false);
  });
  it("rejects selling an asset not held", () => {
    const unheld = SIMULATED_ASSETS.find((a) => a.symbol === "ORBT")!;
    expect(validateOrder("sell", 10, DEMO_PORTFOLIO, unheld).ok).toBe(false);
  });
});

describe("applyOrder sell", () => {
  it("selling returns cash and removes an emptied holding", () => {
    const held = DEMO_PORTFOLIO.holdings.find((h) => h.symbol === "NOVA")!;
    const fullValue = held.shares * nova.price;
    const after = applyOrder(DEMO_PORTFOLIO, nova, "sell", fullValue);
    expect(after.cash).toBeCloseTo(DEMO_PORTFOLIO.cash + fullValue, 4);
    expect(after.holdings.find((h) => h.symbol === "NOVA")).toBeUndefined();
  });
});
