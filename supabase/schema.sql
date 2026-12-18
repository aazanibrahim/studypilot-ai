-- StudyPilot AI — Supabase setup for live shared data.
-- Paste this whole file into Supabase → SQL Editor → New query → Run. It is safe to run again.
--
-- One shared "space" (a demo school) is stored as small JSON documents:
--   profile:<id>   one person's profile + study data
--   classrooms, assignments, announcements, community, leaderboard, parentControls
-- Every signed-in StudyPilot user of the space can read and change the space's documents
-- (it is one fictional demo school). Visitors who are not signed in can read nothing.

create table if not exists public.studypilot_docs (
  space      text        not null,
  key        text        not null,
  data       jsonb       not null,
  client_id  text,
  updated_by uuid        default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (space, key)
);

alter table public.studypilot_docs enable row level security;

-- Let the app's API reach the table (needed when "Grant API access to new tables automatically"
-- is off). Only signed-in users get access; Row Level Security below still applies.
revoke all on public.studypilot_docs from anon;
grant select, insert, update, delete on public.studypilot_docs to authenticated;

drop policy if exists "signed-in users read docs"   on public.studypilot_docs;
drop policy if exists "signed-in users add docs"    on public.studypilot_docs;
drop policy if exists "signed-in users change docs" on public.studypilot_docs;
drop policy if exists "signed-in users remove docs" on public.studypilot_docs;

create policy "signed-in users read docs"   on public.studypilot_docs for select to authenticated using (true);
create policy "signed-in users add docs"    on public.studypilot_docs for insert to authenticated with check (true);
create policy "signed-in users change docs" on public.studypilot_docs for update to authenticated using (true) with check (true);
create policy "signed-in users remove docs" on public.studypilot_docs for delete to authenticated using (true);

-- Keep updated_at / updated_by honest on every change.
create or replace function public.studypilot_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

drop trigger if exists studypilot_touch on public.studypilot_docs;
create trigger studypilot_touch before insert or update on public.studypilot_docs
  for each row execute function public.studypilot_touch();

-- Send changes to other devices live (Supabase Realtime).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'studypilot_docs'
  ) then
    alter publication supabase_realtime add table public.studypilot_docs;
  end if;
end $$;
