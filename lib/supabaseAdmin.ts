import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isConfiguredEnv } from "./utils";

/**
 * Server-only Supabase client using the SERVICE ROLE key.
 *
 * NEVER import this from a client component — the service role key bypasses
 * Row Level Security. The `server-only` import above makes the bundler throw
 * if this module ever leaks into a client bundle.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let adminClient: SupabaseClient | null = null;

/**
 * True only when both the URL and the service role key are present AND are not
 * leftover placeholder values (e.g. from copying .env.example). A half-filled
 * env therefore falls back to the local store instead of failing.
 */
export function isSupabaseConfigured(): boolean {
  return isConfiguredEnv(url) && isConfiguredEnv(serviceRoleKey);
}

/**
 * Returns the admin client, or `null` when Supabase is not configured.
 * Callers should fall back to the local mock store (see `lib/db.ts` /
 * `lib/storage.ts`) when this returns null so the funnel still runs locally.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(url as string, serviceRoleKey as string, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}

export const BUCKET_UPLOADS = process.env.SUPABASE_BUCKET_UPLOADS || "uploads";
export const BUCKET_GENERATED =
  process.env.SUPABASE_BUCKET_GENERATED || "generated";
