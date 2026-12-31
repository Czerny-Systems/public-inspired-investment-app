// Purpose: iPhone-style floating glass tab bar (mobile).
import { NAV_ITEMS, isActiveRoute } from "./nav";
export function FloatingTabBar({ current }: { current: string }) {
  return <nav className="tabbar glass glass-strong" aria-label="Primary">
    {NAV_ITEMS.filter((i) => i.primary).map((item) => (
      <a key={item.route} href={`#/${item.route}`}
        aria-current={isActiveRoute(current, item.route) ? "page" : undefined}>
        <span className="tab-icon" aria-hidden="true">{item.icon}</span>{item.label}
      </a>
    ))}
  </nav>;
}
