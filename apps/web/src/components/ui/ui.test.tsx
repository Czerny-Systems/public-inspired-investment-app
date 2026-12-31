// Purpose: component rendering tests (server-rendered markup checks for
// labels, semantics, and simulated-data honesty).
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { GlassButton } from "./GlassButton";
import { Chip } from "./Chip";
import { EmptyState } from "./EmptyState";
import { ProgressRing } from "./ProgressRing";
import { SimulatedBadge } from "./SimulatedBadge";
import { Avatar, avatarGradient } from "./Avatar";
import { Toggle } from "./Toggle";
import { Sparkline } from "../charts/Sparkline";
import { DonutChart } from "../charts/DonutChart";
import { BarChart } from "../charts/BarChart";
import { parseHash, routeToHash } from "../../hooks/useHashRoute";

describe("ui components", () => {
  it("button renders variant classes and label", () => {
    const html = renderToString(<GlassButton variant="buy">Buy</GlassButton>);
    expect(html).toContain("btn-buy"); expect(html).toContain("Buy");
  });
  it("chip exposes pressed state", () => {
    expect(renderToString(<Chip pressed onClick={() => {}}>Stocks</Chip>)).toContain('aria-pressed="true"');
  });
  it("empty state shows title and body", () => {
    const html = renderToString(<EmptyState title="Nothing" body="Add something" />);
    expect(html).toContain("Nothing"); expect(html).toContain("Add something");
  });
  it("progress ring clamps and labels percent", () => {
    const html = renderToString(<ProgressRing value={1.4} label="done" />);
    expect(html).toContain("100%"); expect(html).toContain('aria-label="done"');
  });
  it("simulated badge is explicit in both modes", () => {
    expect(renderToString(<SimulatedBadge source="demo" />)).toContain("no real money");
    expect(renderToString(<SimulatedBadge source="api" />)).toContain("Simulated");
  });
  it("avatar initials and deterministic gradient", () => {
    expect(renderToString(<Avatar name="Nova Semiconductor" />)).toContain("NS");
    expect(avatarGradient("NOVA")).toBe(avatarGradient("NOVA"));
  });
  it("toggle uses switch semantics", () => {
    const html = renderToString(<Toggle checked label="Alerts" onChange={() => {}} />);
    expect(html).toContain('role="switch"'); expect(html).toContain('aria-checked="true"');
  });
  it("charts render accessible labels with simulated values", () => {
    expect(renderToString(<Sparkline points={[1, 2, 3]} up />)).toContain("svg");
    const donut = renderToString(<DonutChart slices={[{ label: "Cash", value: 50 }, { label: "Stocks", value: 50 }]}
      centerLabel="Total" centerValue="$100" />);
    expect(donut).toContain("Cash 50.0%"); expect(donut).toContain("$100");
    const bars = renderToString(<BarChart label="Movers" items={[{ label: "AAA", value: 2 }]} />);
    expect(bars).toContain("AAA +2.00%");
  });
  it("hash routing parses and builds deep links", () => {
    expect(parseHash("#/asset/NOVA")).toEqual({ name: "asset", param: "NOVA" });
    expect(parseHash("#/")).toEqual({ name: "home" });
    expect(parseHash("")).toEqual({ name: "home" });
    expect(routeToHash({ name: "learn" })).toBe("#/learn");
    expect(routeToHash({ name: "article", param: "etfs-explained" })).toBe("#/article/etfs-explained");
  });
});
