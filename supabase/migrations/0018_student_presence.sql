-- Students publish app-wide online presence; coaches can read student status.
create policy student_presence_coach_read on realtime.messages
for select to authenticated
using (
  realtime.messages.extension = 'presence'
  and (select realtime.topic()) ~* '^student-presence:[0-9a-f-]{36}$'
  and public.is_coach()
  and exists (
    select 1 from public.profiles p
    where p.id::text = split_part((select realtime.topic()), ':', 2)
      and p.role = 'student'
  )
);

create policy student_presence_coach_track on realtime.messages
for insert to authenticated
with check (
  realtime.messages.extension = 'presence'
  and (select realtime.topic()) ~* '^student-presence:[0-9a-f-]{36}$'
  and public.is_coach()
  and exists (
    select 1 from public.profiles p
    where p.id::text = split_part((select realtime.topic()), ':', 2)
      and p.role = 'student'
  )
);

create policy student_presence_student_read on realtime.messages
for select to authenticated
using (
  realtime.messages.extension = 'presence'
  and (select realtime.topic()) = 'student-presence:' || (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'student'
  )
);

create policy student_presence_student_track on realtime.messages
for insert to authenticated
with check (
  realtime.messages.extension = 'presence'
  and (select realtime.topic()) = 'student-presence:' || (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'student'
  )
);