"use client";

import { clamp } from "@/lib/utils";

interface ProgressBarProps {
  /** Current step (1-based). */
  step: number;
  /** Total number of steps. */
  total: number;
  /** Explicit percent override (0-100). Defaults to step/total. */
  percent?: number;
}

/**
 * Top-of-screen progress header used across the funnel steps:
 *   "Passo 1 de 4"                              25%
 *   ▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
 */
export default function ProgressBar({ step, total, percent }: ProgressBarProps) {
  const pct = clamp(
    percent ?? Math.round((step / total) * 100),
    0,
    100
  );

  return (
    <div className="w-full pt-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display text-base tracking-wide text-copa-ink">
          Passo <span className="text-copa-blue">{step}</span> de {total}
        </span>
        <span className="font-display text-base tracking-wide text-copa-ink">
          {pct}%
        </span>
      </div>
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-copa-blue transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
