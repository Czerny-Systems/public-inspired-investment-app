// Purpose: formatting and date helper tests.
import { describe, expect, it } from "vitest";
import { initials, money, parseAmount, pct, pctPlain, pluralize, sharesFmt, truncate } from "./format";
import { addDays, formatDate, nextRunDate, relativeTime } from "./dates";
import { filterByKind, relatedAssets, searchAssets, sortAssets, topMovers } from "./catalog";
import type { Asset } from "../types";
const mk = (symbol: string, price: number, change: number, kind: Asset["kind"] = "stock"): Asset =>
  ({ symbol, name: `${symbol} Co`, kind, price, dayChangePct: change, history: [price], blurb: "" });

describe("formatting", () => {
  it("formats money", () => { expect(money(1234.5)).toBe("$1,234.50"); expect(money(NaN)).toBe("$0.00"); });
  it("formats signed percent", () => { expect(pct(1.5)).toBe("+1.50%"); expect(pct(-2)).toBe("-2.00%"); });
  it("formats plain share percent", () => expect(pctPlain(0.256)).toBe("25.6%"));
  it("formats fractional shares", () => expect(sharesFmt(1.23456)).toBe("1.2346"));
  it("parses typed amounts", () => {
    expect(parseAmount("$1,250.50")).toBe(1250.5);
    expect(parseAmount(" 25 ")).toBe(25);
    expect(Number.isNaN(parseAmount(""))).toBe(true);
    expect(Number.isNaN(parseAmount("abc"))).toBe(true);
  });
  it("initials, pluralize, truncate", () => {
    expect(initials("Practice Investor")).toBe("PI");
    expect(pluralize(1, "like")).toBe("1 like"); expect(pluralize(3, "like")).toBe("3 likes");
    expect(truncate("hello world", 8)).toBe("hello w…"); expect(truncate("hi", 8)).toBe("hi");
  });
});
describe("dates", () => {
  it("relative time buckets", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    expect(relativeTime("2026-01-10T11:59:30Z", now)).toBe("just now");
    expect(relativeTime("2026-01-10T11:30:00Z", now)).toBe("30m ago");
    expect(relativeTime("2026-01-10T09:00:00Z", now)).toBe("3h ago");
    expect(relativeTime("2026-01-08T12:00:00Z", now)).toBe("2d ago");
  });
  it("next run dates by frequency", () => {
    const from = new Date("2026-01-01T00:00:00Z");
    expect(new Date(nextRunDate("weekly", from)).getDate()).toBe(8);
    expect(new Date(nextRunDate("biweekly", from)).getDate()).toBe(15);
    expect(new Date(nextRunDate("monthly", from)).getMonth()).toBe(1);
    expect(new Date(nextRunDate("daily", from)).getDate()).toBe(2);
  });
  it("addDays and formatDate handle bad input", () => {
    expect(formatDate(addDays("2026-01-01T00:00:00Z", 1))).toContain("2026");
    expect(formatDate("not-a-date")).toBe("—");
  });
});
describe("catalog", () => {
  const assets = [mk("AAA", 100, 2), mk("BBB", 50, -1, "etf"), mk("CCC", 200, 5)];
  it("searches symbol, name, kind case-insensitively", () => {
    expect(searchAssets(assets, "aaa")).toHaveLength(1);
    expect(searchAssets(assets, "etf")).toHaveLength(1);
    expect(searchAssets(assets, "")).toHaveLength(3);
  });
  it("filters and sorts", () => {
    expect(filterByKind(assets, "etf")).toHaveLength(1);
    expect(sortAssets(assets, "price-desc")[0].symbol).toBe("CCC");
    expect(sortAssets(assets, "change-asc")[0].symbol).toBe("BBB");
    expect(assets[0].symbol).toBe("AAA"); // original untouched
  });
  it("top movers and related assets", () => {
    expect(topMovers(assets, 2).map((a) => a.symbol)).toEqual(["CCC", "AAA"]);
    expect(relatedAssets(assets[0], assets)[0].symbol).toBe("CCC"); // same kind first
  });
});
