"use client";

import { clamp } from "@/lib/utils";

interface LoadingCardProps {
  title?: string;
  /** Image/GIF shown in the square window. */
  imageSrc: string;
  imageAlt?: string;
  funnyText?: string;
  /** 0-100. */
  progress: number;
  progressLabel?: string;
}

/**
 * "CARREGANDO FOTO" screen — a centered white card with a playful GIF, a funny
 * caption and an animated progress bar. Presentational: the parent drives the
 * `progress` value and decides when to advance.
 */
export default function LoadingCard({
  title = "Carregando foto",
  imageSrc,
  imageAlt = "Carregando",
  funnyText,
  progress,
  progressLabel = "Carregando...",
}: LoadingCardProps) {
  const pct = clamp(Math.round(progress), 0, 100);

  return (
    <main className="app-shell">
      <div className="flex flex-1 flex-col justify-center py-6">
        <section className="surface-card animate-fade-in">
          <h1 className="heading-display text-center text-3xl">{title}</h1>

          <div className="mx-auto mt-5 aspect-square w-44 overflow-hidden rounded-2xl bg-gray-100 shadow-inner">
            {/* GIF — plain img so the animation is preserved (no optimizer). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt={imageAlt}
              className="h-full w-full object-cover"
            />
          </div>

          {funnyText && (
            <p className="mt-5 text-center text-base font-semibold text-copa-ink">
              {funnyText}
            </p>
          )}

          <div className="mt-7">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-sm tracking-wide text-copa-blue">
                {progressLabel}
              </span>
              <span className="font-display text-sm tracking-wide text-copa-blue">
                {pct}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-copa-track">
              <div
                className="h-full rounded-full bg-copa-blue transition-[width] duration-200 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
