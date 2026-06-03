"use client";

import { cn } from "@/lib/utils";

interface StickerPreviewProps {
  name: string;
  club?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  /** Display date "DD-MM-YYYY". */
  birthDate?: string | null;
  photoUrl?: string | null;
  /** Render the diagonal PREVIEW watermark overlay. */
  watermark?: boolean;
  className?: string;
}

/**
 * DOM/CSS rendition of the generic football figurinha. Mirrors the server-side
 * PNG (lib/generateSticker.ts) and is used for the landing hero card stack and
 * lightweight previews. Scales to its parent's width.
 */
export default function StickerPreview({
  name,
  club,
  heightCm,
  weightKg,
  birthDate,
  photoUrl,
  watermark = false,
  className,
}: StickerPreviewProps) {
  const metrics: string[] = [];
  if (birthDate) metrics.push(birthDate);
  if (heightCm) metrics.push(`${(heightCm / 100).toFixed(2)} m`);
  if (weightKg) metrics.push(`${weightKg} kg`);

  return (
    <div
      className={cn(
        "relative aspect-[3/4] w-full select-none overflow-hidden rounded-2xl shadow-card",
        "bg-gradient-to-b from-[#19B8AA] to-[#0B7A74]",
        className
      )}
    >
      {/* abstract green shapes */}
      <div className="pointer-events-none absolute -left-10 -top-8 h-40 w-40 rounded-full bg-[#27C9B7] opacity-30" />
      <div className="pointer-events-none absolute -right-8 -top-6 h-32 w-32 rounded-full bg-[#0A6E69] opacity-50" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1/3 bg-[#0A6E69] opacity-50 [clip-path:polygon(0_40%,100%_10%,100%_100%,0_100%)]" />

      {/* white edge */}
      <div className="pointer-events-none absolute inset-[3px] rounded-2xl border-2 border-white/25" />

      <div className="relative flex h-full flex-col items-center px-[7%] py-[5%]">
        {/* top ribbon */}
        <div className="flex items-center gap-1.5 rounded-lg border-2 border-copa-blue bg-gradient-to-b from-[#FFE25A] to-copa-yellow px-3 py-1">
          <span className="text-sm leading-none">🏆</span>
          <span className="font-display text-base tracking-wider text-copa-blue">
            Copa 2026
          </span>
        </div>

        {/* portrait window */}
        <div className="relative mt-[4%] aspect-square w-[74%] rounded-xl border-[6px] border-copa-yellow bg-[#0A5E5A] shadow-md">
          <div className="absolute inset-[2px] overflow-hidden rounded-lg">
            {photoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={photoUrl}
                alt={name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-4xl">
                ⚽
              </div>
            )}
          </div>
          {/* generic national-flag colour circle */}
          <div className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#1E8A3B]">
            <span className="block h-3.5 w-3.5 rotate-45 bg-copa-yellow">
              <span className="absolute left-1/2 top-1/2 block h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-copa-blue" />
            </span>
          </div>
        </div>

        {/* name bar */}
        <div className="mt-auto w-full rounded-lg border-2 border-copa-blue bg-gradient-to-b from-[#FFE25A] to-copa-yellow py-1.5 text-center">
          <span className="block truncate px-2 font-display text-xl tracking-wide text-copa-blue">
            {(name || "Craque").toUpperCase()}
          </span>
        </div>

        {/* metrics */}
        {metrics.length > 0 && (
          <p className="mt-1.5 text-center text-xs font-bold uppercase tracking-wide text-white">
            {metrics.join("  •  ")}
          </p>
        )}

        {/* club chip */}
        {club && (
          <div className="mt-1.5 w-[80%] rounded-md bg-copa-blue py-1 text-center">
            <span className="block truncate px-2 font-display text-sm tracking-wide text-white">
              {club.toUpperCase()}
            </span>
          </div>
        )}

        <span className="mt-auto text-[10px] font-bold uppercase tracking-widest text-white/80">
          Figurinhas 2026
        </span>
      </div>

      {watermark && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center gap-x-6 gap-y-10 overflow-hidden opacity-40 [transform:rotate(-30deg)_scale(1.4)]"
        >
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="font-display text-2xl tracking-widest text-white"
            >
              PREVIEW
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
