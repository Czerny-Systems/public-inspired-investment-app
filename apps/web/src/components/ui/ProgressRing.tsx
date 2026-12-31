// Purpose: SVG progress ring (onboarding, goals, allocation share).
export function ProgressRing({ value, size = 84, label }: { value: number; size?: number; label: string }) {
  const clamped = Math.min(1, Math.max(0, value));
  const r = (size - 10) / 2; const circumference = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="8" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ring-grad)" strokeWidth="8"
        strokeLinecap="round" strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamped)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <defs><linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#7dd8ff" /><stop offset="100%" stopColor="#b49aff" /></linearGradient></defs>
      <text x="50%" y="54%" textAnchor="middle" fill="var(--ink)" fontWeight="800" fontSize={size * 0.24}>
        {Math.round(clamped * 100)}%</text>
    </svg>
  );
}
