// Purpose: allocation donut with legend values supplied by the caller.
import { arcPath, donutSegments } from "./chartMath";
import { money, pctPlain } from "../../utils/format";
export function DonutChart({ slices, centerLabel, centerValue }: {
  slices: { label: string; value: number }[]; centerLabel: string; centerValue: string;
}) {
  const segments = donutSegments(slices); const size = 200; const r = 78;
  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img"
        aria-label={`Allocation: ${segments.map((s) => `${s.label} ${pctPlain(s.share)}`).join(", ")}`}>
        {segments.map((s) => (
          <path key={s.label} d={arcPath(size / 2, size / 2, r, s.startAngle, s.endAngle)}
            fill="none" stroke={s.color} strokeWidth="26" strokeLinecap="butt" />
        ))}
        <text x="50%" y="47%" textAnchor="middle" fill="var(--muted)" fontSize="13">{centerLabel}</text>
        <text x="50%" y="58%" textAnchor="middle" fill="var(--ink)" fontSize="20" fontWeight="800">{centerValue}</text>
      </svg>
      <ul className="legend" style={{ listStyle: "none", margin: 0, padding: 0, flex: 1, minWidth: 180 }}>
        {segments.map((s) => (
          <li key={s.label} className="legend-item">
            <span className="legend-dot" style={{ background: s.color }} aria-hidden="true" />
            <span style={{ flex: 1 }}>{s.label}</span>
            <strong>{money(s.value)}</strong><span className="muted">{pctPlain(s.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
