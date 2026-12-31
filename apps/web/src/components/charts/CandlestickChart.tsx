// Purpose: hand-rolled SVG candlesticks derived from simulated closes.
import { scaleLinear, toCandles } from "./chartMath";
import { money } from "../../utils/format";
export function CandlestickChart({ series, label, height = 240 }: { series: number[]; label: string; height?: number }) {
  const width = 640; const candles = toCandles(series, 3);
  if (!candles.length) return <p className="muted">Not enough simulated history to chart yet.</p>;
  const min = Math.min(...candles.map((c) => c.low)); const max = Math.max(...candles.map((c) => c.high));
  const slot = width / candles.length; const bodyW = Math.max(4, slot * 0.55);
  const y = (v: number) => scaleLinear(v, min, max, height - 16, 16);
  const last = candles[candles.length - 1];
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img"
        aria-label={`${label}. ${candles.length} simulated candles, latest close ${money(last.close)}.`}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={width} y1={height * f} y2={height * f} stroke="rgba(255,255,255,.08)" strokeDasharray="4 6" />
        ))}
        {candles.map((c, i) => {
          const cx = slot * i + slot / 2; const rising = c.close >= c.open;
          const color = rising ? "var(--up)" : "var(--down)";
          const top = y(Math.max(c.open, c.close)); const bottom = y(Math.min(c.open, c.close));
          return <g key={i}>
            <line x1={cx} x2={cx} y1={y(c.high)} y2={y(c.low)} stroke={color} strokeWidth="1.6" />
            <rect x={cx - bodyW / 2} y={top} width={bodyW} height={Math.max(2, bottom - top)} rx="2" fill={color} opacity=".92" />
          </g>;
        })}
      </svg>
      <figcaption className="small muted">
        Simulated candles · open {money(last.open)} · high {money(last.high)} · low {money(last.low)} · close {money(last.close)}
      </figcaption>
    </figure>
  );
}
