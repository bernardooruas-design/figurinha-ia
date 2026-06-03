import "server-only";
import {
  getSupabaseAdmin,
  BUCKET_UPLOADS,
  BUCKET_GENERATED,
} from "./supabaseAdmin";

/**
 * Storage abstraction.
 *
 * When Supabase is configured, files are uploaded to Storage and a PUBLIC url
 * is returned. When it is NOT configured (local dev without env), we fall back
 * to returning a base64 data URL so the funnel still renders end-to-end.
 *
 * ── Switching to signed URLs later ──────────────────────────────────────────
 * Public URLs are fine for the MVP. To move to signed URLs:
 *   1. Make the buckets private in Supabase.
 *   2. Replace `getPublicUrl(...)` below with
 *        `await client.storage.from(bucket).createSignedUrl(path, expiresIn)`
 *      and persist the `path` (not the URL) on the figurinha row.
 *   3. Add a small route that mints a fresh signed URL on demand.
 * The rest of the app only depends on `uploadImage` returning `{ url, path }`,
 * so nothing else needs to change.
 */

export type StorageBucket = "uploads" | "generated";

function bucketName(bucket: StorageBucket): string {
  return bucket === "uploads" ? BUCKET_UPLOADS : BUCKET_GENERATED;
}

export interface StoredFile {
  url: string;
  path: string;
}

export async function uploadImage(
  bucket: StorageBucket,
  path: string,
  body: Buffer,
  contentType: string
): Promise<StoredFile> {
  const client = getSupabaseAdmin();

  // Local fallback: no Supabase → return an inline data URL.
  if (!client) {
    const url = `data:${contentType};base64,${body.toString("base64")}`;
    return { url, path };
  }

  const { error } = await client.storage
    .from(bucketName(bucket))
    .upload(path, body, {
      contentType,
      upsert: true,
      cacheControl: "3600",
    });

  if (error) {
    throw new Error(`Falha ao enviar para o storage: ${error.message}`);
  }

  const { data } = client.storage.from(bucketName(bucket)).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export { BUCKET_UPLOADS, BUCKET_GENERATED };
