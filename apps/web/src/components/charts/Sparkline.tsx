// Purpose: tiny inline trend line for asset rows.
import { linePoints, pointsToPath } from "./chartMath";
export function Sparkline({ points, up }: { points: number[]; up: boolean }) {
  const pts = linePoints(points.slice(-24), 76, 32, 3);
  return <svg viewBox="0 0 76 32" className="spark" aria-hidden="true">
    <path d={pointsToPath(pts)} fill="none" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"
      stroke={up ? "var(--up)" : "var(--down)"} />
  </svg>;
}
