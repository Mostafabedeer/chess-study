-- Students can subscribe only to their own notification topic, including after a session ends.
create policy live_session_student_notification_student_read on realtime.messages
for select to authenticated
using (
  realtime.messages.extension in ('broadcast', 'presence')
  and exists (
    select 1
    from public.live_sessions s
    where ('student-live:' || s.student_id::text) = (select realtime.topic())
      and s.student_id = auth.uid()
  )
);