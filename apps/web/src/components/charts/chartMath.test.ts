// Purpose: chart geometry tests.
import { describe, expect, it } from "vitest";
import { arcPath, donutSegments, linePoints, pointsToPath, scaleLinear, toCandles } from "./chartMath";

describe("chart math", () => {
  it("scales linearly and handles flat series", () => {
    expect(scaleLinear(5, 0, 10, 0, 100)).toBe(50);
    expect(scaleLinear(5, 5, 5, 0, 100)).toBe(50);
  });
  it("builds line points within bounds", () => {
    const pts = linePoints([10, 20, 15], 100, 50, 5);
    expect(pts).toHaveLength(3);
    expect(pts[0].x).toBe(5); expect(pts[2].x).toBe(95);
    expect(pts[1].y).toBeLessThan(pts[0].y); // higher value, higher on chart
    expect(pointsToPath(pts)).toMatch(/^M/);
    expect(linePoints([], 100, 50)).toEqual([]);
  });
  it("derives candles with high >= close >= low", () => {
    const candles = toCandles([10, 12, 11, 13, 12, 14], 3);
    expect(candles).toHaveLength(2);
    for (const c of candles) {
      expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close));
      expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close));
    }
    expect(candles[0].close).toBe(11);
  });
  it("donut segments cover 360 degrees with shares summing to 1", () => {
    const segs = donutSegments([{ label: "A", value: 75 }, { label: "B", value: 25 }, { label: "C", value: 0 }]);
    expect(segs).toHaveLength(2);
    expect(segs.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
    expect(segs[1].endAngle - segs[0].startAngle).toBeCloseTo(360);
    expect(segs[0].color).not.toBe(segs[1].color);
  });
  it("arc path produces an SVG arc, full circle handled", () => {
    expect(arcPath(50, 50, 40, -90, 90)).toContain("A 40 40");
    expect(arcPath(50, 50, 40, -90, 270)).toContain("a 40 40");
  });
});
