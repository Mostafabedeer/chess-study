create table public.session_notes (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  study_id uuid not null references public.studies(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 10000),
  updated_at timestamptz not null default now()
);

create unique index session_notes_scope_idx
  on public.session_notes (
    coach_id,
    study_id,
    coalesce(student_id::text, 'session')
  );

alter table public.session_notes enable row level security;

create policy session_notes_owner_all on public.session_notes
for all to authenticated
using (
  coach_id = auth.uid()
  and public.is_coach()
  and exists (
    select 1
    from public.studies s
    where s.id = session_notes.study_id
      and s.owner_id = auth.uid()
  )
)
with check (
  coach_id = auth.uid()
  and public.is_coach()
  and exists (
    select 1
    from public.studies s
    where s.id = session_notes.study_id
      and s.owner_id = auth.uid()
  )
);
