-- Live sessions: coach and student board synchronization.
-- NOTE: rename this file with the next free migration number if 0008 is already used.
-- After running it, in Supabase go to Project Settings > Realtime Settings and turn OFF "Allow public access".

create table public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id),
  student_id uuid not null references public.profiles(id),
  study_id uuid references public.studies(id) on delete set null,
  chapter_id uuid references public.chapters(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'ended')),
  sharing boolean not null default true,
  state jsonb not null default '{}'::jsonb,       -- last state snapshot for late joiners
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  updated_at timestamptz not null default now()
);

create unique index live_sessions_one_active_per_coach on public.live_sessions (coach_id) where status = 'active';
create index live_sessions_student_active on public.live_sessions (student_id) where status = 'active';

alter table public.live_sessions enable row level security;

-- The coach manages their own sessions, only with a student who has the study assigned.
create policy live_sessions_coach on public.live_sessions for all to authenticated
  using (coach_id = auth.uid() and public.is_coach())
  with check (
    coach_id = auth.uid() and public.is_coach()
    and (study_id is null or exists (
      select 1 from public.assignments a
      where a.study_id = live_sessions.study_id and a.student_id = live_sessions.student_id))
  );

-- The student can only read sessions addressed to them.
create policy live_sessions_student on public.live_sessions for select to authenticated
  using (student_id = auth.uid());

-- Demo accounts cannot delete sessions (they can start and end them).
create policy demo_no_delete_live_sessions on public.live_sessions as restrictive for delete to authenticated
  using (not public.is_demo());

-- Is the signed-in user the coach or the student of this active session topic ("session:<uuid>")?
create or replace function public.is_live_participant(p_topic text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.live_sessions s
    where ('session:' || s.id::text) = p_topic
      and s.status = 'active'
      and (s.coach_id = auth.uid() or s.student_id = auth.uid())
  );
$$;

-- Realtime Authorization: only participants can receive and send on their session channel.
create policy live_session_receive on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('broadcast', 'presence') and public.is_live_participant((select realtime.topic())));
create policy live_session_send on realtime.messages for insert to authenticated
  with check (realtime.messages.extension in ('broadcast', 'presence') and public.is_live_participant((select realtime.topic())));

-- Let the student's app hear about new sessions (Postgres Changes respects the RLS above).
alter publication supabase_realtime add table public.live_sessions;