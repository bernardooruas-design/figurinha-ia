/**
 * Tiny className combiner (avoids pulling in clsx/tailwind-merge for an MVP).
 * Accepts strings and falsy values.
 */
export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(" ");
}

// Leftover placeholder tokens (from .env.example and similar templates). A var
// set to one of these is treated as "not configured" so the app falls back
// cleanly instead of trying to reach a fake project.
const PLACEHOLDER_RE =
  /(your-project|your-anon|your-service|your-[a-z-]*key|<[^>]*>|changeme|placeholder|example\.supabase)/i;

/** True only if an env value is present AND not an obvious placeholder. */
export function isConfiguredEnv(value: string | undefined | null): boolean {
  const t = (value ?? "").trim();
  return t.length > 0 && !PLACEHOLDER_RE.test(t);
}

/** Format a BRL price from a number of reais. */
export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** Clamp a number to a [min, max] range. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Build a date-like string for the card (e.g. "02-06-2026"). */
export function todayStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/** Safe sleep helper for simulated/mock async work. */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Escape a string so it can be safely interpolated into SVG/XML markup
 * (used by the sticker composer when baking in the child name / club).
 */
export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
