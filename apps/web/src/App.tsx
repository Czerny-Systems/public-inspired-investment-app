// Purpose: route composition. Hash routing keeps every view deep-linkable
// (#/portfolio, #/asset/NOVA, #/learn/etfs-explained) with working
// back/forward. All data is simulated and labelled throughout.
import { useEffect, useState } from "react";
import { AppProvider, useApp } from "./state/AppContext";
import { useHashRoute } from "./hooks/useHashRoute";
import { AppShell } from "./components/layout/AppShell";
import { Skeleton } from "./components/ui/Skeleton";
import { HomePage } from "./features/home/HomePage";
import { PortfolioPage } from "./features/portfolio/PortfolioPage";
import { AssetPage } from "./features/asset/AssetPage";
import { DiscoverPage } from "./features/discover/DiscoverPage";
import { WatchlistPage } from "./features/watchlist/WatchlistPage";
import { OrdersPage } from "./features/orders/OrdersPage";
import { RecurringPage } from "./features/recurring/RecurringPage";
import { AlertsPage } from "./features/alerts/AlertsPage";
import { LearnPage } from "./features/learn/LearnPage";
import { ArticlePage } from "./features/learn/ArticlePage";
import { CommunityPage } from "./features/community/CommunityPage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { Onboarding } from "./features/onboarding/Onboarding";
import { HelpPage } from "./features/help/HelpPage";
import { LegalPage } from "./features/legal/LegalPage";
import { NotFoundPage } from "./features/legal/NotFoundPage";

const TITLES: Record<string, string> = {
  home: "Home", portfolio: "Portfolio", discover: "Discover", watchlists: "Watchlists",
  orders: "Orders", recurring: "Recurring", alerts: "Alerts", learn: "Learn",
  community: "Community", profile: "Profile", help: "Help", legal: "Legal",
};
function RoutedApp() {
  const { route, navigate } = useHashRoute();
  const { loading, onboardingDone } = useApp();
  const [tourOpen, setTourOpen] = useState(false);
  const showOnboarding = tourOpen || (!loading && !onboardingDone);

  useEffect(() => {
    const title = route.name === "asset" && route.param
      ? `${route.param.toUpperCase()} (simulated)`
      : TITLES[route.name] ?? "Northstar Invest";
    document.title = `${title} — Northstar Invest (Simulated)`;
  }, [route]);

  const page = loading ? (
    <div className="page"><h1>Loading simulated market…</h1>
      <Skeleton count={4} label="Loading simulated market data" /></div>
  ) : (() => {
    switch (route.name) {
      case "home": return <HomePage navigate={navigate} />;
      case "portfolio": return <PortfolioPage navigate={navigate} />;
      case "asset": return route.param
        ? <AssetPage symbol={route.param} navigate={navigate} />
        : <DiscoverPage navigate={navigate} />;
      case "discover": return <DiscoverPage navigate={navigate} />;
      case "watchlists": case "watchlist": return <WatchlistPage navigate={navigate} />;
      case "orders": return <OrdersPage navigate={navigate} />;
      case "recurring": return <RecurringPage />;
      case "alerts": return <AlertsPage />;
      case "learn": return <LearnPage navigate={navigate} />;
      case "article": return <ArticlePage id={route.param ?? ""} navigate={navigate} />;
      case "community": return <CommunityPage />;
      case "profile": return <ProfilePage navigate={navigate} />;
      case "help": return <HelpPage navigate={navigate} replayOnboarding={() => setTourOpen(true)} />;
      case "legal": return <LegalPage doc={route.param ?? "terms"} navigate={navigate} />;
      default: return <NotFoundPage path={route.param ? `${route.name}/${route.param}` : route.name} navigate={navigate} />;
    }
  })();

  return (
    <AppShell current={route.name} navigate={navigate}>
      {page}
      {showOnboarding && <Onboarding onDone={() => setTourOpen(false)} />}
    </AppShell>
  );
}
export default function App() {
  return <AppProvider><RoutedApp /></AppProvider>;
}
