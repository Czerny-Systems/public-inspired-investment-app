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
