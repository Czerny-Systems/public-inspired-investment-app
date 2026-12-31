// Purpose: safe localStorage wrapper. Simulated practice state persists
// on-device; corrupt or unavailable storage degrades to in-memory only.
export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
export function saveJson(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: keep running */ }
}
export function removeKey(key: string): void {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}
