// Purpose: single navigation model shared by tab bar, sidebar, footer.
export interface NavItem { route: string; label: string; icon: string; primary?: boolean }
export const NAV_ITEMS: NavItem[] = [
  { route: "home", label: "Home", icon: "⌂", primary: true },
  { route: "portfolio", label: "Portfolio", icon: "◔", primary: true },
  { route: "discover", label: "Discover", icon: "⌕", primary: true },
  { route: "watchlists", label: "Watchlists", icon: "★", primary: true },
  { route: "community", label: "Community", icon: "◎", primary: true },
  { route: "orders", label: "Orders", icon: "≣" },
  { route: "recurring", label: "Recurring", icon: "↻" },
  { route: "alerts", label: "Alerts", icon: "♪" },
  { route: "learn", label: "Learn", icon: "▤" },
  { route: "profile", label: "Profile", icon: "◉" },
  { route: "help", label: "Help", icon: "?" },
];
export const isActiveRoute = (current: string, item: string): boolean =>
  current === item || (item === "discover" && current === "asset") || (item === "learn" && current === "article");
