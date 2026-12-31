// Purpose: 404 for unknown hash routes, with useful exits.
import { EmptyState } from "../../components/ui/EmptyState";
import { GlassButton } from "../../components/ui/GlassButton";
import type { Route } from "../../types";
export function NotFoundPage({ path, navigate }: { path: string; navigate: (r: Route) => void }) {
  return (
    <div className="page">
      <h1>Page not found</h1>
      <EmptyState icon="✦" title="That route drifted off the map"
        body={`“#/${path}” is not a Northstar Invest page. Your simulated portfolio is safe where you left it.`}
        action={<span style={{ display: "inline-flex", gap: ".6rem", flexWrap: "wrap", justifyContent: "center" }}>
          <GlassButton variant="primary" onClick={() => navigate({ name: "home" })}>Go home</GlassButton>
          <GlassButton onClick={() => navigate({ name: "discover" })}>Discover assets</GlassButton>
        </span>} />
    </div>
  );
}
