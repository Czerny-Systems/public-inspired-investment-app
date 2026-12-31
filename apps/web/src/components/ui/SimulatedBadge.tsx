// Purpose: the simulated-data label shown wherever numbers appear.
export function SimulatedBadge({ source }: { source?: "api" | "demo" }) {
  return source === "api"
    ? <span className="badge badge-api">Simulated · practice API</span>
    : <span className="badge">Simulated demo data · no real money</span>;
}
