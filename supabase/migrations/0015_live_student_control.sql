-- Live sessions: the coach can let the student move and draw.
-- NOTE: use the next free migration number if 0012 is taken.
alter table public.live_sessions
  add column if not exists student_control boolean not null default false;