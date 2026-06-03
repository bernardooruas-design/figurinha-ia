"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import ProgressBar from "./ProgressBar";

interface StepLayoutProps {
  /** Show the "Passo X de N" + percent header. */
  step?: number;
  total?: number;
  percent?: number;
  /** Big icon (emoji or lucide) rendered at the top of the card. */
  icon?: ReactNode;
  title?: string;
  subtitle?: ReactNode;
  /** Number of dots to render under the card (0 = none). */
  dots?: number;
  /** Active dot index (0-based). */
  activeDot?: number;
  children: ReactNode;
  className?: string;
}

/**
 * Shared scaffold for every funnel step: yellow page → optional progress
 * header → centered white card (icon/title/subtitle/body) → step dots.
 */
export default function StepLayout({
  step,
  total,
  percent,
  icon,
  title,
  subtitle,
  dots = 0,
  activeDot = 0,
  children,
  className,
}: StepLayoutProps) {
  const showProgress = step != null && total != null;

  return (
    <main className="app-shell">
      {showProgress && (
        <ProgressBar step={step} total={total} percent={percent} />
      )}

      <div className="flex flex-1 flex-col justify-center py-6">
        <section className={cn("surface-card animate-fade-in", className)}>
          {icon && (
            <div className="mb-3 flex justify-center text-5xl leading-none">
              {icon}
            </div>
          )}
          {title && (
            <h1 className="heading-display text-center text-3xl">{title}</h1>
          )}
          {subtitle && (
            <p className="mt-1.5 text-center text-base text-copa-muted">
              {subtitle}
            </p>
          )}
          <div className={cn(title || subtitle ? "mt-6" : "")}>{children}</div>
        </section>

        {dots > 0 && (
          <div className="mt-6 flex items-center justify-center gap-2.5">
            {Array.from({ length: dots }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-3 w-3 rounded-full transition-colors",
                  i === activeDot ? "bg-copa-blue" : "bg-copa-blue/25"
                )}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
