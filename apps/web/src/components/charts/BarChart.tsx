// Purpose: simple labelled SVG bar chart (e.g. day-change comparison).
import { pct } from "../../utils/format";
export function BarChart({ items, label }: { items: { label: string; value: number }[]; label: string }) {
  const width = 640; const rowH = 34; const height = items.length * rowH + 8;
  const maxAbs = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  const mid = width / 2;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img"
      aria-label={`${label}: ${items.map((i) => `${i.label} ${pct(i.value)}`).join(", ")}`}>
      <line x1={mid} x2={mid} y1="0" y2={height} stroke="rgba(255,255,255,.18)" />
      {items.map((item, i) => {
        const w = (Math.abs(item.value) / maxAbs) * (width / 2 - 90);
        const positive = item.value >= 0;
        return <g key={item.label}>
          <text x={positive ? mid - 10 : mid + 10} y={i * rowH + 22} textAnchor={positive ? "end" : "start"}
            fill="var(--ink)" fontSize="14" fontWeight="700">{item.label}</text>
          <rect x={positive ? mid : mid - w} y={i * rowH + 8} width={Math.max(2, w)} height="18" rx="6"
            fill={positive ? "var(--up)" : "var(--down)"} opacity=".9" />
          <text x={positive ? mid + w + 10 : mid - w - 10} y={i * rowH + 22}
            textAnchor={positive ? "start" : "end"} fill="var(--muted)" fontSize="13">{pct(item.value)}</text>
        </g>;
      })}
    </svg>
  );
}
