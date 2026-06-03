"use client";

import { forwardRef, useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  error?: string | null;
  options: SelectOption[];
  placeholder?: string;
}

/** Rounded dropdown matching the Input styling, with a custom chevron. */
const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, options, placeholder = "--", className, id, value, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block font-display text-xs uppercase tracking-wide text-copa-blue"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          value={value}
          aria-invalid={error ? true : undefined}
          className={cn(
            "w-full appearance-none rounded-2xl border-2 bg-white px-4 py-3.5 pr-9 text-base text-copa-ink",
            "transition-colors focus:outline-none focus:ring-4",
            value === "" ? "text-copa-muted/70" : "text-copa-ink",
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-200"
              : "border-gray-200 focus:border-copa-blue focus:ring-copa-blue/20",
            className
          )}
          {...props}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-copa-muted"
        />
      </div>
      {error && (
        <p className="mt-1.5 text-sm font-semibold text-red-500">{error}</p>
      )}
    </div>
  );
});

export default Select;
