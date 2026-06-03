import "server-only";
import { randomUUID } from "node:crypto";
import { getSupabaseAdmin } from "./supabaseAdmin";
import type {
  CreateFigurinhaInput,
  Figurinha,
  FigurinhaStatus,
  PaymentStatus,
} from "@/types/figurinha";

/**
 * Figurinha repository.
 *
 * Talks to the `figurinhas` table when Supabase is configured. Otherwise it
 * uses a process-local in-memory store so the whole funnel works during local
 * development without any backend. (In-memory data does not survive a server
 * restart and is not shared across serverless instances — that's expected for
 * the no-Supabase fallback only.)
 */

const TABLE = "figurinhas";

// ── In-memory fallback store ────────────────────────────────────────────────
// Pinned to `globalThis` so it's a TRUE singleton for the whole Node process.
// Without this, `next dev` bundles each route handler separately and they'd get
// their own copy of the Map — so a figurinha created by /api/figurinhas could be
// invisible to /api/generate ("figurinha não encontrada"). This keeps local
// dev (no Supabase) reliable. NOTE: it still does NOT span multiple serverless
// instances — use Supabase for production.
const globalForStore = globalThis as unknown as {
  __figurinhaMemoryStore__?: Map<string, Figurinha>;
};
const memoryStore: Map<string, Figurinha> =
  globalForStore.__figurinhaMemoryStore__ ?? new Map<string, Figurinha>();
globalForStore.__figurinhaMemoryStore__ = memoryStore;

function nowIso(): string {
  return new Date().toISOString();
}

export async function createFigurinha(
  input: CreateFigurinhaInput
): Promise<Figurinha> {
  const client = getSupabaseAdmin();

  const base = {
    child_name: input.childName,
    club: input.club ?? null,
    weight_kg: input.weightKg ?? null,
    height_cm: input.heightCm ?? null,
    birth_date: input.birthDate ?? null,
    email: input.email ?? null,
    original_photo_url: input.originalPhotoUrl ?? null,
    status: (input.originalPhotoUrl ? "photo_uploaded" : "draft") as FigurinhaStatus,
  };

  if (!client) {
    const row: Figurinha = {
      id: randomUUID(),
      generated_portrait_url: null,
      preview_card_url: null,
      final_card_url: null,
      payment_status: "unpaid",
      created_at: nowIso(),
      updated_at: nowIso(),
      ...base,
    };
    memoryStore.set(row.id, row);
    return row;
  }

  const { data, error } = await client
    .from(TABLE)
    .insert(base)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Não foi possível criar a figurinha: ${error?.message}`);
  }
  return data as Figurinha;
}

export async function getFigurinha(id: string): Promise<Figurinha | null> {
  const client = getSupabaseAdmin();

  if (!client) {
    return memoryStore.get(id) ?? null;
  }

  const { data, error } = await client
    .from(TABLE)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Não foi possível carregar a figurinha: ${error.message}`);
  }
  return (data as Figurinha) ?? null;
}

export interface FigurinhaUpdate {
  status?: FigurinhaStatus;
  payment_status?: PaymentStatus;
  generated_portrait_url?: string | null;
  preview_card_url?: string | null;
  final_card_url?: string | null;
  club?: string | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  original_photo_url?: string | null;
}

export async function updateFigurinha(
  id: string,
  patch: FigurinhaUpdate
): Promise<Figurinha> {
  const client = getSupabaseAdmin();

  if (!client) {
    const existing = memoryStore.get(id);
    if (!existing) throw new Error("Figurinha não encontrada.");
    const updated: Figurinha = {
      ...existing,
      ...patch,
      updated_at: nowIso(),
    };
    memoryStore.set(id, updated);
    return updated;
  }

  const { data, error } = await client
    .from(TABLE)
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Não foi possível atualizar a figurinha: ${error?.message}`);
  }
  return data as Figurinha;
}
