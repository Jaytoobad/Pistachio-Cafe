-- Pistachio Cafe: events table (OPTIONAL, not run automatically).
-- Adds one new table. Nothing existing is altered, renamed or deleted.
-- Run once in the Supabase SQL editor when you are ready to manage events from the admin.
-- To undo: drop table public.events;  (only events are affected)

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue text,
  cover_url text,
  registration_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'completed', 'cancelled')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events enable row level security;

-- Table-level access so the anon/authenticated roles can reach the RLS policies.
grant select on public.events to anon;
grant select on public.events to authenticated;

-- Visitors only ever see events that were published (including ones later marked
-- completed or cancelled, so the page can say so). Drafts stay private.
drop policy if exists "events_public_read" on public.events;
create policy "events_public_read"
  on public.events
  for select
  to public
  using (status in ('published', 'completed', 'cancelled'));

-- Active staff can read and manage everything via the SECURITY DEFINER is_staff()
-- function (bypasses the staff table's own RLS, which caused a nested-RLS 403).
drop policy if exists "events_staff_all" on public.events;
create policy "events_staff_all"
  on public.events
  for all
  to public
  using (public.is_staff())
  with check (public.is_staff());

create index if not exists events_starts_at_idx on public.events (starts_at);
