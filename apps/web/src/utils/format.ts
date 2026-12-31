// Purpose: display formatting. One source of truth so money/percent/share
// rendering is identical on every screen.
export const money = (n: number): string =>
  (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const moneyCompact = (n: number): string =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
export const pct = (n: number, digits = 2): string => `${n >= 0 ? "+" : ""}${n.toFixed(digits)}%`;
export const pctPlain = (share: number, digits = 1): string => `${(share * 100).toFixed(digits)}%`;
export const sharesFmt = (n: number): string =>
  n.toLocaleString("en-US", { maximumFractionDigits: 4, minimumFractionDigits: 0 });
export const priceFmt = (n: number): string => money(n);
export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[$,\s]/g, "");
  if (cleaned === "" || cleaned === "." || cleaned === "-") return NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}
export const initials = (name: string): string =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : plural}`;
export const truncate = (text: string, max: number): string =>
  text.length <= max ? text : `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
