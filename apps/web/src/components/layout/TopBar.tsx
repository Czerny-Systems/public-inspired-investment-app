// Purpose: sticky glass top bar: brand (mobile), simulated label,
// notifications sheet trigger, profile shortcut.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { SimulatedBadge } from "../ui/SimulatedBadge";
import { Sheet } from "../ui/Sheet";
import { EmptyState } from "../ui/EmptyState";
import { relativeTime } from "../../utils/dates";
export function TopBar({ navigate }: { navigate: (route: { name: string }) => void }) {
  const { source, notifications, markNotificationsRead } = useApp();
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;
  return <>
    <header className="topbar">
      <div className="brand"><span className="logo" aria-hidden="true">✦</span> Northstar Invest</div>
      <span className="topbar-spacer" />
      <SimulatedBadge source={source} />
      <button type="button" className="icon-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        onClick={() => { setOpen(true); }}>
        <span aria-hidden="true">♪</span>{unread > 0 && <span className="notif-dot" aria-hidden="true" />}
      </button>
      <button type="button" className="icon-btn" aria-label="Open profile and settings"
        onClick={() => navigate({ name: "profile" })}><span aria-hidden="true">◉</span></button>
    </header>
    {open && <Sheet title="Notifications" onClose={() => { setOpen(false); markNotificationsRead(); }}>
      <p className="muted small">Simulated practice notifications, stored on this device.</p>
      {notifications.length === 0
        ? <EmptyState icon="♪" title="Nothing here" body="Order fills and alert triggers will appear here." />
        : notifications.map((n) => (
          <article key={n.id} className="comment">
            <strong>{n.title}</strong> {!n.read && <span className="badge">New</span>}
            <p className="muted" style={{ margin: ".2rem 0" }}>{n.body}</p>
            <small className="muted">{relativeTime(n.createdAt)}</small>
          </article>
        ))}
    </Sheet>}
  </>;
}
