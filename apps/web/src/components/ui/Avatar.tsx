// Purpose: gradient initial avatar for assets and people.
import { initials } from "../../utils/format";
const HUES: [string, string][] = [["#aee9ff", "#8f7bff"], ["#7df0bc", "#3aa0ff"], ["#ffd9a0", "#ff8fb2"], ["#c4b5fd", "#67e8f9"], ["#fda4af", "#fbbf24"]];
export function avatarGradient(seed: string): string {
  let hash = 0; for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  const [a, b] = HUES[hash % HUES.length];
  return `linear-gradient(145deg, ${a}, ${b})`;
}
export function Avatar({ name, round = false, label }: { name: string; round?: boolean; label?: string }) {
  return <span className={`avatar ${round ? "avatar-round" : ""}`} style={{ background: avatarGradient(name) }}
    role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{initials(name)}</span>;
}
