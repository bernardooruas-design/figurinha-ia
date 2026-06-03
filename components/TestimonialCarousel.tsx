"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface TestimonialCarouselProps {
  /** Image sources (testimonial screenshots), one slide each. */
  items: string[];
}

/**
 * Single-card testimonial carousel: one screenshot at a time inside a dark
 * rounded card, blue circular prev/next arrows on the sides, and dot
 * indicators below. Loops around at the ends.
 */
export default function TestimonialCarousel({ items }: TestimonialCarouselProps) {
  const [index, setIndex] = useState(0);
  const total = items.length;

  if (total === 0) return null;

  const go = (dir: number) => setIndex((i) => (i + dir + total) % total);

  return (
    <div>
      <div className="relative">
        {/* card */}
        <div className="overflow-hidden rounded-2xl border-2 border-copa-blue bg-[#0b141a] shadow-card">
          {/* crossfade between slides; height follows the current image */}
          <img
            key={items[index]}
            src={items[index]}
            alt={`Depoimento de cliente ${index + 1} de ${total}`}
            className="block w-full animate-fade-in"
            loading="lazy"
          />
        </div>

        {/* prev / next arrows */}
        <button
          type="button"
          aria-label="Depoimento anterior"
          onClick={() => go(-1)}
          className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-copa-blue text-white shadow-button transition-colors hover:bg-copa-blue-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-copa-blue/30"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          aria-label="Próximo depoimento"
          onClick={() => go(1)}
          className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-copa-blue text-white shadow-button transition-colors hover:bg-copa-blue-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-copa-blue/30"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* dots */}
      <div className="mt-4 flex items-center justify-center gap-2">
        {items.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={`Ir para o depoimento ${i + 1}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className={cn(
              "h-2.5 rounded-full transition-all",
              i === index
                ? "w-2.5 bg-copa-blue"
                : "w-2.5 bg-copa-ink/20 hover:bg-copa-ink/40"
            )}
          />
        ))}
      </div>
    </div>
  );
}
