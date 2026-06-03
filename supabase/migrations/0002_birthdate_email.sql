-- ============================================================================
-- Add birth_date + email to figurinhas
-- (collected on Step 2 — "DATA DE NASCIMENTO" + "SEU MELHOR E-MAIL")
-- Run AFTER 0001_figurinhas.sql.
-- ============================================================================

alter table public.figurinhas
  add column if not exists birth_date date,
  add column if not exists email text;
