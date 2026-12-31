// Purpose: API normalizer tests — backend DTO shapes map onto frontend
// models, and malformed payloads degrade safely.
import { describe, expect, it } from "vitest";
import { newId, normalizeAlert, normalizeAsset, normalizeNotification, normalizeOrder, normalizePortfolio, normalizePost, normalizeProfile, normalizeRecurring, normalizeWatchlist } from "./api";

describe("api normalizers", () => {
  it("normalizes a rich backend asset", () => {
    const a = normalizeAsset({ symbol: "NOVA", name: "Nova", kind: "stock", price: 120, dayChangePct: 1.2,
      history: [100, 110, 120], blurb: "x", category: "Tech", dividendYieldPct: 0.5, riskLevel: "Moderate",
      week52Low: 80, week52High: 140, simulatedMarketCapUsd: 1000, isSimulated: true });
    expect(a.symbol).toBe("NOVA"); expect(a.category).toBe("Tech"); expect(a.week52High).toBe(140);
  });
  it("normalizes portfolio holdings, dropping computed DTO fields", () => {
    const p = normalizePortfolio({ cash: 500, holdings: [{ symbol: "AAA", name: "A", shares: 2,
      averageCost: 80, currentPrice: 100, marketValue: 200 }], totalValue: 700 });
    expect(p).toEqual({ cash: 500, holdings: [{ symbol: "AAA", shares: 2, averageCost: 80 }] });
  });
  it("normalizes order results with placedAtUtc", () => {
    const o = normalizeOrder({ orderId: "o1", symbol: "AAA", side: "buy", amountUsd: 50, shares: 0.5,
      price: 100, status: "filled-simulated", idempotencyKey: "k", placedAtUtc: "2026-01-01T00:00:00Z" });
    expect(o.id).toBe("o1"); expect(o.source).toBe("api"); expect(o.createdAt).toContain("2026");
  });
  it("normalizes watchlist, recurring, alert DTOs", () => {
    expect(normalizeWatchlist({ id: "w", name: "Main", symbols: ["AAA"], createdAtUtc: "2026-01-01" }).createdAt).toBe("2026-01-01");
    const rec = normalizeRecurring({ id: "r", symbol: "AAA", amountUsd: 25, frequency: "weekly",
      isActive: false, nextRunAtUtc: "2026-01-08", startAtUtc: "2026-01-01" });
    expect(rec.active).toBe(false); expect(rec.nextDate).toBe("2026-01-08");
    const alert = normalizeAlert({ id: "a", symbol: "AAA", condition: "below", targetPrice: 90, isActive: true, createdAtUtc: "2026-01-01" });
    expect(alert.condition).toBe("below"); expect(alert.active).toBe(true);
  });
  it("normalizes feed posts and notifications", () => {
    const post = normalizePost({ id: "p", author: "Seed", body: "hello", likeCount: 4, likedByMe: true,
      createdAtUtc: "2026-01-01", comments: [{ id: "c", author: "B", body: "hi", createdAtUtc: "2026-01-01" }] });
    expect(post.text).toBe("hello"); expect(post.likes).toBe(4); expect(post.liked).toBe(true);
    expect(post.comments[0].text).toBe("hi"); expect(post.simulated).toBe(true);
    const n = normalizeNotification({ id: "n", title: "T", body: "B", isRead: true, createdAtUtc: "2026-01-01" });
    expect(n.read).toBe(true);
  });
  it("maps backend profile flags into preferences", () => {
    const profile = normalizeProfile({ displayName: "J", memberSinceUtc: "2026-01-01",
      priceAlertNotifications: false, emailNotifications: true, communityNotifications: true });
    expect(profile.displayName).toBe("J");
    expect(profile.preferences.notifications.priceAlerts).toBe(false);
    expect(profile.preferences.notifications.orderUpdates).toBe(true);
  });
  it("survives malformed payloads", () => {
    expect(normalizeAsset({}).symbol).toBe("");
    expect(normalizePortfolio({}).holdings).toEqual([]);
    expect(normalizePost({}).comments).toEqual([]);
  });
  it("newId prefixes and is unique", () => {
    const a = newId("ord"); const b = newId("ord");
    expect(a.startsWith("ord-")).toBe(true); expect(a).not.toBe(b);
  });
});
