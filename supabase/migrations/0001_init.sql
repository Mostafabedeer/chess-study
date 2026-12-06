-- Chess Study App: initial schema, RLS and helpers.
create extension if not exists pgcrypto;

-- Tables ---------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position int not null default 0
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('coach', 'student')),
  fide_id text,
  created_at timestamptz not null default now()
);

create table public.studies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  description text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies(id) on delete cascade,
  title text not null,
  position int not null default 0,
  pgn text not null default '',          -- full PGN with variations and comments
  orientation text not null default 'white' check (orientation in ('white', 'black')),
  start_fen text,
  created_at timestamptz not null default now()
);

create table public.assignments (
  study_id uuid not null references public.studies(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  last_viewed_at timestamptz,
  primary key (study_id, student_id)
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text,
  invited_by uuid not null references public.profiles(id),
  token uuid not null unique default gen_random_uuid(),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),   -- the coach
  student_id uuid references public.profiles(id),          -- set when the game came from a student
  white text, black text,
  white_elo int, black_elo int,
  result text, event text, date date,
  eco text, opening text,
  pgn text not null,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  parent_id uuid references public.comments(id) on delete cascade,  -- set for replies
  ply int,                                                           -- which move it refers to
  body text not null,
  created_at timestamptz not null default now()
);

create index on public.studies (owner_id, category_id);
create index on public.chapters (study_id, position);
create index on public.assignments (student_id);
create index on public.comments (chapter_id, created_at);
create index on public.games (owner_id, white, black);
create index on public.games (opening);

-- Helpers --------------------------------------------------------------
create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'coach');
$$;

create or replace function public.is_assigned(p_study uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.assignments where study_id = p_study and student_id = auth.uid());
$$;

create or replace function public.can_read_chapter(p_chapter uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chapters c join public.studies s on s.id = c.study_id
    where c.id = p_chapter
      and (s.owner_id = auth.uid() or exists (
        select 1 from public.assignments a where a.study_id = s.id and a.student_id = auth.uid()))
  );
$$;

-- A student marks a study as viewed (students cannot update assignments directly).
create or replace function public.mark_study_viewed(p_study uuid) returns void
language sql security definer set search_path = public as $$
  update public.assignments set last_viewed_at = now()
  where study_id = p_study and student_id = auth.uid();
$$;

-- New auth users always start as students. Promote the coach manually:
--   update public.profiles set role = 'coach' where id = '<your user id>';
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row-level security ---------------------------------------------------
alter table public.categories  enable row level security;
alter table public.profiles    enable row level security;
alter table public.studies     enable row level security;
alter table public.chapters    enable row level security;
alter table public.assignments enable row level security;
alter table public.invites     enable row level security;
alter table public.games       enable row level security;
alter table public.comments    enable row level security;

-- categories: everyone signed in reads; the coach writes
create policy categories_read  on public.categories for select to authenticated using (true);
create policy categories_write on public.categories for all to authenticated
  using (public.is_coach()) with check (public.is_coach());

-- profiles: read your own; the coach reads all; update your own name and FIDE id
create policy profiles_read_own   on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_read_coach on public.profiles for select to authenticated using (public.is_coach());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- studies
create policy studies_coach   on public.studies for all to authenticated
  using (owner_id = auth.uid() and public.is_coach()) with check (owner_id = auth.uid() and public.is_coach());
create policy studies_student on public.studies for select to authenticated using (public.is_assigned(id));

-- chapters
create policy chapters_coach on public.chapters for all to authenticated
  using (exists (select 1 from public.studies s where s.id = study_id and s.owner_id = auth.uid() and public.is_coach()))
  with check (exists (select 1 from public.studies s where s.id = study_id and s.owner_id = auth.uid() and public.is_coach()));
create policy chapters_student on public.chapters for select to authenticated using (public.is_assigned(study_id));

-- assignments: the coach manages; a student reads their own
create policy assignments_coach on public.assignments for all to authenticated
  using (exists (select 1 from public.studies s where s.id = study_id and s.owner_id = auth.uid() and public.is_coach()))
  with check (exists (select 1 from public.studies s where s.id = study_id and s.owner_id = auth.uid() and public.is_coach()));
create policy assignments_student on public.assignments for select to authenticated using (student_id = auth.uid());

-- invites: coach only (accepting an invite runs on the server with the service role)
create policy invites_coach on public.invites for all to authenticated
  using (invited_by = auth.uid() and public.is_coach()) with check (invited_by = auth.uid() and public.is_coach());

-- games: coach only for now (student uploads are a later decision)
create policy games_coach on public.games for all to authenticated
  using (owner_id = auth.uid() and public.is_coach()) with check (owner_id = auth.uid() and public.is_coach());

-- comments: read what you can read; write as yourself on chapters you can read
create policy comments_read   on public.comments for select to authenticated using (public.can_read_chapter(chapter_id));
create policy comments_insert on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_read_chapter(chapter_id));
create policy comments_delete on public.comments for delete to authenticated using (author_id = auth.uid());

-- Seed ----------------------------------------------------------------
insert into public.categories (name, position) values
  ('Opening', 1), ('Middlegame', 2), ('Endgame', 3), ('Strategy', 4), ('Tactics', 5);
