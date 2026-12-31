// Purpose: shell composition — skip link, sidebar/tab bar, top bar,
// main landmark, footer with legal links, toasts.
import type { ReactNode } from "react";
import { useApp } from "../../state/AppContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { useIsDesktop, usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { FloatingTabBar } from "./FloatingTabBar";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { ToastStack } from "../ui/Toast";
export function AppShell({ current, navigate, children }: {
  current: string; navigate: (route: { name: string; param?: string }) => void; children: ReactNode;
}) {
  const { source, toasts, dismissToast, profile } = useApp();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const systemReducedMotion = usePrefersReducedMotion();
  const appearance = profile.preferences.appearance;
  return (
    <div className="shell" data-glass={appearance.glassIntensity}
      data-motion={appearance.reduceMotion || systemReducedMotion ? "reduce" : undefined}
      data-compact={appearance.compactRows || undefined}>
      <a className="skip-link" href="#main">Skip to content</a>
      {isDesktop && <Sidebar current={current} source={source} />}
      <div>
        <TopBar navigate={navigate} />
        {!online && <p role="status" className="badge" style={{ margin: ".8rem clamp(1rem,4vw,2rem) 0" }}>
          You are offline — showing labelled simulated demo data</p>}
        <main id="main" className="main" tabIndex={-1}>{children}</main>
        <footer className="footer">
          <nav aria-label="Legal and help">
            <a href="#/legal/terms">Terms</a><a href="#/legal/privacy">Privacy</a>
            <a href="#/legal/risk">Risk disclosure</a><a href="#/help">Help &amp; FAQ</a><a href="#/learn">Learn</a>
          </nav>
          <p>Northstar Invest by Czerny Systems is a simulated investing practice app.
            All companies, prices, balances, and posts are fictional/simulated. No real money moves,
            nothing here is financial advice. <a href="https://www.czernysystems.com">www.czernysystems.com</a></p>
        </footer>
      </div>
      {!isDesktop && <FloatingTabBar current={current} />}
      <ToastStack toasts={toasts} dismiss={dismissToast} />
    </div>
  );
}
