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
              or (s.status = 'active' and realtime.messages.event in ('rejected', 'control_notice'))
            )
          )
          or (
            s.student_id = auth.uid()
            and s.status = 'active'
            and (
              realtime.messages.event in ('request_state', 'control_request')
              or (
                realtime.messages.event = 'action'
                and s.sharing = true
                and s.student_control = true
              )
            )
          )
        )
    )
  )
);