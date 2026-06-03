"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
  loading?: boolean;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-2xl font-display uppercase tracking-wide " +
  "text-lg px-6 py-4 transition-all duration-150 active:translate-y-[2px] disabled:cursor-not-allowed " +
  "disabled:opacity-60 focus:outline-none focus-visible:ring-4 focus-visible:ring-copa-blue/30";

const variants: Record<Variant, string> = {
  primary:
    "bg-copa-blue text-white shadow-button hover:bg-copa-blue-dark active:shadow-button-press",
  secondary:
    "bg-white text-copa-blue border-2 border-copa-blue/30 shadow-sm hover:border-copa-blue",
  ghost: "bg-transparent text-copa-blue hover:bg-copa-blue/5",
};

/** Big, rounded, playful CTA button used throughout the funnel. */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", fullWidth = true, loading = false, className, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(base, variants[variant], fullWidth && "w-full", className)}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
});

export default Button;
