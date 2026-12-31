// Purpose: consistent section heading with optional action link.
import type { ReactNode } from "react";
export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return <div className="section-head"><h2>{title}</h2>{action}</div>;
}
