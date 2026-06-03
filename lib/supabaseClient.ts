"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isConfiguredEnv } from "./utils";

/**
 * Browser-side Supabase client (anon key only).
 *
 * Auth is intentionally NOT used in the first MVP, so this client is only
 * useful for direct-from-browser reads or (later) realtime subscriptions.
 * All writes and storage uploads go through server routes that use the
 * service-role client in `supabaseAdmin.ts`.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowser(): SupabaseClient | null {
  if (!isConfiguredEnv(url) || !isConfiguredEnv(anonKey)) return null;
  if (!browserClient) {
    browserClient = createClient(url as string, anonKey as string, {
      auth: { persistSession: false },
    });
  }
  return browserClient;
}

export const isSupabaseBrowserConfigured =
  isConfiguredEnv(url) && isConfiguredEnv(anonKey);
