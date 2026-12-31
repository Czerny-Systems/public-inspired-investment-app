// Purpose: loading placeholder blocks.
export function Skeleton({ count = 3, label = "Loading simulated data" }: { count?: number; label?: string }) {
  return <div className="grid" role="status" aria-busy="true" aria-label={label}>
    {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" aria-hidden="true" />)}
  </div>;
}
