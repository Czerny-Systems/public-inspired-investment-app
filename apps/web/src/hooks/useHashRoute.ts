// Purpose: hash routing. Deep-linkable (#/asset/NOVA), back/forward work
// through native hashchange, no router dependency.
import { useCallback, useEffect, useState } from "react";
import type { Route } from "../types";
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, "").replace(/\/$/, "");
  if (!path) return { name: "home" };
  const [name, param] = path.split("/");
  return { name, param: param ? decodeURIComponent(param) : undefined };
}
export function routeToHash(route: Route): string {
  return route.param ? `#/${route.name}/${encodeURIComponent(route.param)}` : `#/${route.name}`;
}
export function useHashRoute(): { route: Route; navigate: (route: Route) => void } {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => { setRoute(parseHash(location.hash)); window.scrollTo({ top: 0 }); };
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  const navigate = useCallback((next: Route) => {
    const hash = routeToHash(next);
    if (location.hash === hash) setRoute(next); else location.hash = hash;
  }, []);
  return { route, navigate };
}
