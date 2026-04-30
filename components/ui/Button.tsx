"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-6 text-base",
};

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-canvas hover:bg-accent/90 disabled:bg-accent/40 disabled:cursor-not-allowed",
  secondary:
    "bg-canvas-raised text-ink border border-line hover:border-line-strong disabled:opacity-50",
  ghost:
    "bg-transparent text-ink-dim hover:text-ink hover:bg-canvas-raised disabled:opacity-50",
  danger:
    "bg-bad text-bad-text border border-bad-text/30 hover:bg-bad/80 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: Props) {
  return (
    <button
      className={[
        "inline-flex items-center justify-center rounded font-medium transition-colors",
        SIZES[size],
        VARIANTS[variant],
        className ?? "",
      ].join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
