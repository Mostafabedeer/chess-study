-- Restrict live-session broadcasts by role and permit private student notification topics.
-- The product allows one active session per student, including across coaches.
do $$
begin
  if exists (
    select 1
    from public.live_sessions
    where status = 'active'
    group by student_id
    having count(*) > 1
  ) then
    raise exception 'Resolve duplicate active live sessions per student before applying this migration.';
  end if;
end;
$$;

create unique index live_sessions_one_active_per_student
  on public.live_sessions (student_id)
  where status = 'active';

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.expire_stale_student_live_session()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is not null
    and new.coach_id = auth.uid()
    and exists (
      select 1
      from public.studies st
      join public.assignments a on a.study_id = st.id
      where st.id = new.study_id
        and st.owner_id = new.coach_id
        and a.student_id = new.student_id
    )
  then
    update public.live_sessions
    set status = 'ended',
        ended_at = clock_timestamp(),
        updated_at = clock_timestamp()
    where student_id = new.student_id
      and status = 'active'
      and updated_at < clock_timestamp() - interval '3 hours';
  end if;

  return new;
end;
$$;

revoke all on function private.expire_stale_student_live_session()
  from public, anon, authenticated;

create trigger expire_stale_student_live_session_before_insert
  before insert on public.live_sessions
  for each row execute function private.expire_stale_student_live_session();

drop policy if exists live_session_send on realtime.messages;

create policy live_session_send on realtime.messages for insert to authenticated
with check (
  (
    realtime.messages.extension = 'presence'
    and public.is_live_participant((select realtime.topic()))
  )
  or (
    realtime.messages.extension = 'broadcast'
    and exists (
      select 1
      from public.live_sessions s
      where ('session:' || s.id::text) = (select realtime.topic())
        and (
          (
            s.coach_id = auth.uid()
            and (
              (s.status = 'active' and realtime.messages.event = 'state')
              or (s.status in ('active', 'ended') and realtime.messages.event = 'ended')
            )
          )
          or (
            s.student_id = auth.uid()
            and s.status = 'active'
            and realtime.messages.event = 'request_state'
          )
        )
    )
  )
);

create policy student_live_notification_channel on realtime.messages for select to authenticated
using (
  realtime.messages.extension in ('broadcast', 'presence')
  and (select realtime.topic()) = 'student-live:' || auth.uid()::text
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student'
  )
);

create policy profiles_student_live_coach on public.profiles for select to authenticated
using (
  role = 'coach'
  and exists (
    select 1
    from public.live_sessions s
    where s.coach_id = profiles.id
      and s.student_id = auth.uid()
      and s.status = 'active'
  )
);