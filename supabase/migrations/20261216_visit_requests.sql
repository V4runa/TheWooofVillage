-- ============================================================================
-- Puppy visit requests
-- Additive. Creates one new table. Does not alter dogs, waitlist, reservations,
-- reviews, or the merchant profile.
--
-- Safe to run in the same session as supabase/migrations/20261106_waitlist_color.sql.
-- Do not rerun supabase/migrations/20261106_waitlist.sql.
--
-- Apply once in the Supabase SQL editor. Until it runs, visit booking stays
-- hidden and the public page says it is coming soon.
-- ============================================================================

create table if not exists public.visit_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Set null if the listing is removed, so the request itself is kept.
  dog_id uuid references public.dogs (id) on delete set null,
  dog_name text not null,

  buyer_name text not null,
  buyer_phone text,
  buyer_email text,
  note text,

  requested_at timestamptz not null,
  confirmed_at timestamptz,

  status text not null default 'new'
    check (status in ('new', 'confirmed', 'completed', 'cancelled')),

  constraint visit_requests_contact_check check (
    coalesce(length(btrim(buyer_phone)), 0) > 0
    or coalesce(length(btrim(buyer_email)), 0) > 0
  )
);

create index if not exists visit_requests_requested_at_idx
  on public.visit_requests (requested_at);

create index if not exists visit_requests_status_idx
  on public.visit_requests (status, requested_at);

alter table public.visit_requests enable row level security;

-- No anon or authenticated policies. Buyers cannot read the list.
-- The Next.js server uses the service role, which bypasses RLS.
