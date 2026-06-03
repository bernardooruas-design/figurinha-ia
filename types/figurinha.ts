/**
 * Shared domain types for the figurinha funnel.
 * Mirrors the `figurinhas` table in Supabase (see /supabase/migrations).
 */

export type FigurinhaStatus =
  | "draft"
  | "photo_uploaded"
  | "generating"
  | "ready"
  | "failed"
  | "paid";

export type PaymentStatus = "unpaid" | "paid";

export interface Figurinha {
  id: string;
  child_name: string;
  club: string | null;
  weight_kg: number | null;
  height_cm: number | null;
  /** ISO date string "YYYY-MM-DD". */
  birth_date: string | null;
  email: string | null;
  original_photo_url: string | null;
  generated_portrait_url: string | null;
  preview_card_url: string | null;
  final_card_url: string | null;
  status: FigurinhaStatus;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

/** Payload accepted by POST /api/figurinhas */
export interface CreateFigurinhaInput {
  childName: string;
  club?: string | null;
  weightKg?: number | null;
  heightCm?: number | null;
  /** ISO date string "YYYY-MM-DD". */
  birthDate?: string | null;
  email?: string | null;
  originalPhotoUrl?: string | null;
}

/** The data the multi-step client form collects before persisting. */
export interface FigurinhaDraft {
  childName: string;
  photoUrl: string | null;
  birthDate: string | null;
  email: string;
  club: string;
  weightKg: number | null;
  heightCm: number | null;
}

/** Shape returned by the upload route. */
export interface UploadResult {
  url: string;
  path: string;
}

/** Shape returned by the generate route + status route. */
export interface GenerationResult {
  id: string;
  status: FigurinhaStatus;
  previewCardUrl: string | null;
  finalCardUrl: string | null;
  generatedPortraitUrl: string | null;
}
