// Purpose: pure state transition tests.
import { describe, expect, it } from "vitest";
import { activeRecurringMonthlyTotal, addComment, isWatched, normalizeWatchlists, removeById, toggleLike, toggleSymbolInList, triggeredAlerts, upsertById } from "./logic";
import type { CommunityPost, PriceAlert, RecurringPlan, Watchlist } from "../types";

const list: Watchlist = { id: "1", name: "Main", symbols: ["AAA"], createdAt: "" };
const post: CommunityPost = { id: "p1", author: "A", handle: "@a", text: "hi", createdAt: "", likes: 2, liked: false, comments: [], simulated: true };

describe("watchlist logic", () => {
  it("toggles symbols in and out", () => {
    expect(toggleSymbolInList(list, "BBB").symbols).toEqual(["AAA", "BBB"]);
    expect(toggleSymbolInList(list, "AAA").symbols).toEqual([]);
    expect(list.symbols).toEqual(["AAA"]); // immutable
  });
  it("isWatched scans all lists", () => {
    expect(isWatched([list], "AAA")).toBe(true);
    expect(isWatched([list], "ZZZ")).toBe(false);
  });
  it("normalizes legacy string-array watchlists from the API", () => {
    const normalized = normalizeWatchlists(["AAA", "BBB"], []);
    expect(normalized[0].symbols).toEqual(["AAA", "BBB"]);
    expect(normalizeWatchlists(null, [list])).toEqual([list]);
    expect(normalizeWatchlists([], [list])).toEqual([list]);
  });
});
describe("community logic", () => {
  it("like toggles count both ways and never below zero", () => {
    const liked = toggleLike([post], "p1");
    expect(liked[0].likes).toBe(3); expect(liked[0].liked).toBe(true);
    expect(toggleLike(liked, "p1")[0].likes).toBe(2);
  });
  it("adds comments immutably", () => {
    const next = addComment([post], "p1", { id: "c1", author: "B", text: "yo", createdAt: "" });
    expect(next[0].comments).toHaveLength(1); expect(post.comments).toHaveLength(0);
  });
});
describe("plans, alerts, collections", () => {
  it("monthly pace weights frequencies and ignores paused plans", () => {
    const plans: RecurringPlan[] = [
      { id: "1", symbol: "AAA", amountUsd: 100, frequency: "monthly", nextDate: "", active: true, createdAt: "" },
      { id: "2", symbol: "BBB", amountUsd: 100, frequency: "monthly", nextDate: "", active: false, createdAt: "" },
      { id: "3", symbol: "CCC", amountUsd: 10, frequency: "weekly", nextDate: "", active: true, createdAt: "" },
    ];
    expect(activeRecurringMonthlyTotal(plans)).toBeCloseTo(100 + 10 * (52 / 12));
  });
  it("finds triggered active alerts only", () => {
    const alerts: PriceAlert[] = [
      { id: "1", symbol: "AAA", condition: "above", targetPrice: 90, active: true, createdAt: "" },
      { id: "2", symbol: "AAA", condition: "below", targetPrice: 90, active: true, createdAt: "" },
      { id: "3", symbol: "AAA", condition: "above", targetPrice: 90, active: false, createdAt: "" },
    ];
    expect(triggeredAlerts(alerts, () => 100).map((a) => a.id)).toEqual(["1"]);
    expect(triggeredAlerts(alerts, () => undefined)).toEqual([]);
  });
  it("upsert and remove by id", () => {
    expect(upsertById([{ id: "1", v: 1 }], { id: "1", v: 2 })[0].v).toBe(2);
    expect(upsertById([{ id: "1", v: 1 }], { id: "2", v: 2 })).toHaveLength(2);
    expect(removeById([{ id: "1" }, { id: "2" }], "1")).toEqual([{ id: "2" }]);
  });
});
