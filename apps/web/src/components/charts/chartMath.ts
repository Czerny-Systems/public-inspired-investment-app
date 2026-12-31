// Purpose: pure chart geometry, unit-tested separately from rendering.
export interface Candle { open: number; high: number; low: number; close: number }
/** Derive deterministic OHLC candles from a close-price series. */
export function toCandles(series: number[], group = 3): Candle[] {
  const candles: Candle[] = [];
  for (let i = 0; i < series.length; i += group) {
    const slice = series.slice(i, i + group);
    if (!slice.length) continue;
    const open = i === 0 ? slice[0] : series[i - 1];
    const close = slice[slice.length - 1];
    const spread = Math.max(...slice) - Math.min(...slice);
    candles.push({
      open, close,
      high: Math.max(...slice, open, close) + spread * 0.15,
      low: Math.min(...slice, open, close) - spread * 0.15,
    });
  }
  return candles;
}
export function scaleLinear(value: number, min: number, max: number, outMin: number, outMax: number): number {
  if (max === min) return (outMin + outMax) / 2;
  return outMin + ((value - min) / (max - min)) * (outMax - outMin);
}
export function linePoints(series: number[], width: number, height: number, pad = 6): { x: number; y: number }[] {
  if (!series.length) return [];
  const min = Math.min(...series); const max = Math.max(...series);
  return series.map((v, i) => ({
    x: series.length === 1 ? width / 2 : pad + (i / (series.length - 1)) * (width - pad * 2),
    y: scaleLinear(v, min, max, height - pad, pad),
  }));
}
export const pointsToPath = (points: { x: number; y: number }[]): string =>
  points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
export interface DonutSegment { label: string; value: number; share: number; startAngle: number; endAngle: number; color: string }
export const DONUT_COLORS = ["#7dd8ff", "#3ddc97", "#b49aff", "#ffc24d", "#ff8fb2", "#94a3b8"];
export function donutSegments(slices: { label: string; value: number }[]): DonutSegment[] {
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0);
  let angle = -90;
  return slices.filter((s) => s.value > 0).map((slice, i) => {
    const share = total ? slice.value / total : 0;
    const startAngle = angle; angle += share * 360;
    return { ...slice, share, startAngle, endAngle: angle, color: DONUT_COLORS[i % DONUT_COLORS.length] };
  });
}
export function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}
export function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle + 90);
  const end = polarToCartesian(cx, cy, r, startAngle + 90);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  if (endAngle - startAngle >= 359.99) {
    return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0`;
  }
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}
