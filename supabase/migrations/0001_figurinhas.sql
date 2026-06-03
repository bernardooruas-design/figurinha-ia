-- ============================================================================
-- Figurinha da Copa 2026 — initial schema
-- Run in: Supabase Dashboard → SQL Editor (or `supabase db push`)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ── Table ───────────────────────────────────────────────────────────────────
create table if not exists public.figurinhas (
  id uuid primary key default gen_random_uuid(),
  child_name text not null,
  club text,
  weight_kg integer,
  height_cm integer,
  original_photo_url text,
  generated_portrait_url text,
  preview_card_url text,
  final_card_url text,
  status text not null default 'draft',
  payment_status text not null default 'unpaid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- keep status / payment_status within the known set
  constraint figurinhas_status_check check (
    status in ('draft', 'photo_uploaded', 'generating', 'ready', 'failed', 'paid')
  ),
  constraint figurinhas_payment_status_check check (
    payment_status in ('unpaid', 'paid')
  ),
  -- light sanity bounds (mirrors the app-level validation)
  constraint figurinhas_weight_check check (weight_kg is null or (weight_kg between 1 and 300)),
  constraint figurinhas_height_check check (height_cm is null or (height_cm between 1 and 300))
);

create index if not exists figurinhas_status_idx on public.figurinhas (status);
create index if not exists figurinhas_created_at_idx on public.figurinhas (created_at desc);

-- ── updated_at trigger ───────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_figurinhas_updated_at on public.figurinhas;

create trigger set_figurinhas_updated_at
before update on public.figurinhas
for each row
execute function public.set_updated_at();

-- ── Row Level Security (very secure: deny-by-default) ────────────────────────
-- This app has NO Supabase Auth in the MVP. Every read/write goes through the
-- server using the SERVICE ROLE key, which BYPASSES RLS. So the safest posture
-- is: enable RLS and define NO policies for anon/authenticated. That means the
-- public anon key (exposed in the browser) can neither read nor write any row.
alter table public.figurinhas enable row level security;

-- Force RLS even for the table owner, leaving service_role as the only access.
alter table public.figurinhas force row level security;

-- Be explicit: the browser-facing roles get no table privileges at all.
revoke all on public.figurinhas from anon, authenticated;

-- (Intentionally no CREATE POLICY statements. When you later add Supabase Auth
--  and want users to read their own figurinhas, add a policy such as:
--
--   alter table public.figurinhas add column user_id uuid references auth.users(id);
--   create policy "owner can read" on public.figurinhas
--     for select to authenticated using (auth.uid() = user_id);
-- )
