// Purpose: hand-rolled SVG line/area chart with gridlines, min/max
// labels, and a pointer scrubber that reports the hovered value.
import { useId, useState } from "react";
import { linePoints, pointsToPath } from "./chartMath";
import { money } from "../../utils/format";
export function LineChart({ series, label, height = 220 }: { series: number[]; label: string; height?: number }) {
  const width = 640; const gradientId = useId();
  const [hover, setHover] = useState<number | null>(null);
  if (series.length < 2) return <p className="muted">Not enough simulated history to chart yet.</p>;
  const pts = linePoints(series, width, height, 14);
  const min = Math.min(...series); const max = Math.max(...series);
  const up = series[series.length - 1] >= series[0];
  const stroke = up ? "var(--up)" : "var(--down)";
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    setHover(Math.min(series.length - 1, Math.max(0, Math.round(ratio * (series.length - 1)))));
  };
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img"
        aria-label={`${label}. Simulated range ${money(min)} to ${money(max)}, latest ${money(series[series.length - 1])}.`}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={up ? "#3ddc97" : "#ff7a72"} stopOpacity=".32" />
          <stop offset="100%" stopColor={up ? "#3ddc97" : "#ff7a72"} stopOpacity="0" />
        </linearGradient></defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={width} y1={height * f} y2={height * f} stroke="rgba(255,255,255,.08)" strokeDasharray="4 6" />
        ))}
        <path d={`${pointsToPath(pts)} L${width - 14},${height} L14,${height} Z`} fill={`url(#${gradientId})`} />
        <path d={pointsToPath(pts)} fill="none" stroke={stroke} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <>
          <line x1={pts[hover].x} x2={pts[hover].x} y1="0" y2={height} stroke="rgba(255,255,255,.35)" />
          <circle cx={pts[hover].x} cy={pts[hover].y} r="6" fill="#fff" stroke={stroke} strokeWidth="3" />
        </>}
      </svg>
      <figcaption className="small muted" aria-live="polite">
        {hover !== null
          ? `Simulated value at point ${hover + 1} of ${series.length}: ${money(series[hover])}`
          : `Simulated range ${money(min)} – ${money(max)} · latest ${money(series[series.length - 1])}`}
      </figcaption>
    </figure>
  );
}
