// Purpose: liquid-glass surface container used by every feature.
import type { CSSProperties, ReactNode } from "react";
export function GlassCard({ children, className = "", strong = false, labelledBy, style }: {
  children: ReactNode; className?: string; strong?: boolean; labelledBy?: string; style?: CSSProperties;
}) {
  return <section aria-labelledby={labelledBy} style={style}
    className={`glass card ${strong ? "glass-strong" : ""} ${className}`}>{children}</section>;
}
