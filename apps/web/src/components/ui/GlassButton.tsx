// Purpose: glass pill button with semantic variants.
import type { ButtonHTMLAttributes, ReactNode } from "react";
type Variant = "default" | "primary" | "buy" | "sell" | "ghost" | "danger";
export function GlassButton({ variant = "default", small = false, block = false, children, className = "", ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; block?: boolean; children: ReactNode }) {
  const variantClass = variant === "default" ? "" : `btn-${variant}`;
  return <button {...rest} className={`btn ${variantClass} ${small ? "btn-sm" : ""} ${block ? "btn-block" : ""} ${className}`}>{children}</button>;
}
