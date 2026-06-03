-- ============================================================================
-- Storage buckets for Figurinha da Copa 2026
-- Run in: Supabase Dashboard → SQL Editor
-- (You can also create these in the dashboard: Storage → New bucket.)
-- ============================================================================

-- `uploads`   → user-uploaded face photos
-- `generated` → generated portraits + composed cards (preview & final)
--
-- For the MVP both buckets are PUBLIC so the public URLs render directly and
-- the server-side composer can fetch the source photo over HTTP.
insert into storage.buckets (id, name, public)
values
  ('uploads', 'uploads', true),
  ('generated', 'generated', true)
on conflict (id) do update set public = excluded.public;

-- ── Storage RLS ──────────────────────────────────────────────────────────────
-- Writes are performed exclusively by the SERVICE ROLE (server routes), which
-- bypasses storage RLS. We therefore add NO insert/update/delete policies for
-- anon/authenticated. Public *reads* work because the buckets are public.
--
-- ──────────────────────────────────────────────────────────────────────────
-- LATER: switching to PRIVATE buckets + signed URLs
--   1. Set `public = false` for both buckets above.
--   2. In lib/storage.ts, return `createSignedUrl(path, expiresIn)` instead of
--      `getPublicUrl(path)` and persist the storage *path* on the row.
--   3. In lib/generateSticker.ts, download the source photo via the admin
--      client (`storage.from('uploads').download(path)`) instead of fetch(url),
--      since a private object has no anonymous HTTP URL.
-- ──────────────────────────────────────────────────────────────────────────
