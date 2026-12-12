-- Allow a coach to notify only the student in their active live session.
create policy live_session_student_notification_coach_read on realtime.messages
for select to authenticated
using (
  realtime.messages.extension in ('broadcast', 'presence')
  and exists (
    select 1
    from public.live_sessions s
    where ('student-live:' || s.student_id::text) = (select realtime.topic())
      and s.coach_id = auth.uid()
      and s.status = 'active'
  )
);

create policy live_session_student_notification_send on realtime.messages
for insert to authenticated
with check (
  realtime.messages.extension = 'broadcast'
  and realtime.messages.event = 'session_started'
  and exists (
    select 1
    from public.live_sessions s
    where ('student-live:' || s.student_id::text) = (select realtime.topic())
      and s.coach_id = auth.uid()
      and s.status = 'active'
  )
);