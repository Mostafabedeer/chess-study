-- Demo mode flag, invite expiry, and demo restrictions.
-- Run this on BOTH Supabase projects (private app and demo app).

alter table public.profiles add column if not exists is_demo boolean not null default false;
alter table public.invites  add column if not exists expires_at timestamptz not null default (now() + interval '7 days');

create or replace function public.is_demo() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_demo from public.profiles where id = auth.uid()), false);
$$;

-- Restrictive policies are ANDed with the normal ones: a demo user can look around and edit,
-- but cannot delete content or send invites.
create policy demo_no_delete_studies     on public.studies     as restrictive for delete to authenticated using (not public.is_demo());
create policy demo_no_delete_chapters    on public.chapters    as restrictive for delete to authenticated using (not public.is_demo());
create policy demo_no_delete_games       on public.games       as restrictive for delete to authenticated using (not public.is_demo());
create policy demo_no_delete_categories  on public.categories  as restrictive for delete to authenticated using (not public.is_demo());
create policy demo_no_delete_assignments on public.assignments as restrictive for delete to authenticated using (not public.is_demo());
create policy demo_no_invites            on public.invites     as restrictive for insert to authenticated with check (not public.is_demo());
