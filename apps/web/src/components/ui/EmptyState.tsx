// Purpose: honest empty states with an optional next action.
import type { ReactNode } from "react";
export function EmptyState({ icon = "✦", title, body, action }: { icon?: string; title: string; body: string; action?: ReactNode }) {
  return <div className="glass empty"><span className="empty-icon" aria-hidden="true">{icon}</span>
    <h3>{title}</h3><p>{body}</p>{action}</div>;
}
