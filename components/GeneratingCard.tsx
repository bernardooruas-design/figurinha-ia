"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, Play, Pause } from "lucide-react";
import { clamp } from "@/lib/utils";

interface GeneratingCardProps {
  /** 0-100. */
  progress: number;
  /** Elapsed seconds, for the "5s" style counter. */
  seconds: number;
  /** Path to the vertical promo video (H.264 .mp4 in /public/assets). */
  videoSrc?: string;
  posterSrc?: string;
}

/**
 * "GERANDO SUA FIGURINHA" screen. Plays a vertical promo video while the
 * backend composes the card. Progress is simulated by the parent and reconciled
 * with the real API response.
 *
 * VIDEO: served from /public/assets/gerando.mp4 (H.264 + AAC), streamed via
 * range requests (`preload="metadata"`).
 *
 * SOUND: we try to autoplay WITH sound. Browsers only allow that after the user
 * has interacted with the page — which they have (they clicked through the whole
 * funnel). If a stricter browser (e.g. iOS Safari) still blocks it, we fall back
 * to muted playback and show a one-tap "ativar som" button.
 */
export default function GeneratingCard({
  progress,
  seconds,
  videoSrc = "/assets/gerando.mp4",
  posterSrc,
}: GeneratingCardProps) {
  const pct = clamp(Math.round(progress), 0, 100);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [needsUnmute, setNeedsUnmute] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Attempt unmuted autoplay; fall back to muted + an unmute affordance.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let cancelled = false;

    (async () => {
      try {
        v.muted = false;
        v.volume = 1;
        await v.play();
        if (!cancelled) setNeedsUnmute(false);
      } catch {
        // Sound autoplay blocked — play muted so the video still runs.
        try {
          v.muted = true;
          await v.play();
          if (!cancelled) setNeedsUnmute(true);
        } catch {
          /* even muted autoplay blocked; the controls/poster remain */
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  function enableSound() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    v.volume = 1;
    void v.play().catch(() => {});
    setNeedsUnmute(false);
  }

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }

  return (
    <main className="app-shell">
      <div className="flex flex-1 flex-col justify-center py-6">
        <section className="surface-card animate-fade-in">
          <h1 className="heading-display text-center text-3xl leading-tight">
            Gerando sua figurinha
          </h1>
          <p className="mt-2 text-center text-base font-extrabold text-copa-blue">
            Não saia dessa tela, leva até 2 minutos.
          </p>

          {/* vertical video */}
          <div className="relative mx-auto mt-5 aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-2xl bg-copa-blue/90">
            {/* animated fallback behind the video */}
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-copa-blue via-copa-blue-light to-[#19B8AA]" />
            <video
              ref={videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              loop
              playsInline
              preload="metadata"
              poster={posterSrc}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            >
              <source src={videoSrc} type="video/mp4" />
            </video>

            {/* tap anywhere on the video to play / pause */}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pausar vídeo" : "Reproduzir vídeo"}
              className="absolute inset-0 z-10 flex items-center justify-center focus:outline-none"
            >
              {!isPlaying && (
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white">
                  <Play className="ml-1 h-8 w-8" fill="currentColor" />
                </span>
              )}
            </button>

            {/* small persistent play/pause control (discoverability) */}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pausar vídeo" : "Reproduzir vídeo"}
              className="absolute right-2 top-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" fill="currentColor" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
              )}
            </button>

            {/* shown only if the browser blocked sound autoplay */}
            {needsUnmute && (
              <button
                type="button"
                onClick={enableSound}
                aria-label="Ativar som do vídeo"
                className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 bg-black/55 py-2.5 font-display text-sm uppercase tracking-wide text-white"
              >
                <Volume2 className="h-4 w-4" />
                Toque para ativar o som
              </button>
            )}
          </div>

          <p className="mt-5 text-center text-base font-extrabold leading-snug text-copa-blue">
            Adquira sua figurinha HOJE e concorra a{" "}
            <span className="text-copa-success">MIL REAIS</span> no dia
            11/06/2026 início dos jogos.
          </p>

          {/* progress */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-sm tracking-wide text-copa-blue">
                {seconds}s
              </span>
              <span className="font-display text-sm tracking-wide text-copa-blue">
                {pct}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-copa-track">
              <div
                className="h-full rounded-full bg-copa-blue transition-[width] duration-300 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
