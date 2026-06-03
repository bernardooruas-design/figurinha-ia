"use client";

import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
}

/** Rounded rectangle input with gray border + friendly error state. */
const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, className, id, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block font-display text-sm uppercase tracking-wide text-copa-blue"
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(
          "w-full rounded-2xl border-2 bg-white px-5 py-4 text-lg text-copa-ink placeholder:text-copa-muted/70",
          "transition-colors focus:outline-none focus:ring-4",
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
            : "border-gray-200 focus:border-copa-blue focus:ring-copa-blue/20",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm font-semibold text-red-500">{error}</p>}
    </div>
  );
});

export default Input;
