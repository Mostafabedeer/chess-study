-- Homework assignments, reusable exercises, and server-checked exercise attempts.

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  fen text not null check (length(fen) between 1 and 128),
  title text not null check (length(title) between 1 and 160),
  question text not null check (length(question) between 1 and 500),
  tags text[] not null default '{}',
  difficulty smallint not null default 3 check (difficulty between 1 and 5),
  source jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_solutions (
  exercise_id uuid primary key references public.exercises(id) on delete cascade,
  lines jsonb not null check (
    jsonb_typeof(lines) = 'array'
    and jsonb_array_length(lines) > 0
  ),
  checkmate_moves jsonb not null default '[]'::jsonb check (jsonb_typeof(checkmate_moves) = 'array'),
  accept_any_checkmate boolean not null default false,
  hint text,
  explanation text,
  updated_at timestamptz not null default now()
);

create table public.homeworks (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(title) between 1 and 160),
  instructions text not null default '' check (length(instructions) <= 4000),
  due_at timestamptz,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.homework_items (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homeworks(id) on delete cascade,
  item_type text not null check (item_type in ('exercise', 'chapter')),
  exercise_id uuid references public.exercises(id) on delete restrict,
  chapter_id uuid references public.chapters(id) on delete restrict,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  unique (homework_id, id),
  unique (homework_id, position),
  check (
    (item_type = 'exercise' and exercise_id is not null and chapter_id is null)
    or (item_type = 'chapter' and chapter_id is not null and exercise_id is null)
  )
);

create table public.homework_assignees (
  homework_id uuid not null references public.homeworks(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'assigned'
    check (status in ('assigned', 'in_progress', 'completed', 'reviewed')),
  started_at timestamptz,
  completed_at timestamptz,
  reviewed_at timestamptz,
  coach_feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (homework_id, student_id)
);

create table public.exercise_attempts (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null,
  item_id uuid not null,
  student_id uuid not null,
  moves_played jsonb not null default '[]'::jsonb check (jsonb_typeof(moves_played) = 'array'),
  accepted_moves jsonb not null default '[]'::jsonb check (jsonb_typeof(accepted_moves) = 'array'),
  wrong_moves integer not null default 0 check (wrong_moves >= 0),
  hints_used integer not null default 0 check (hints_used >= 0),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  status text not null default 'in_progress' check (status in ('in_progress', 'solved', 'gave_up')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (homework_id, item_id, student_id),
  foreign key (homework_id, item_id)
    references public.homework_items(homework_id, id) on delete cascade,
  foreign key (homework_id, student_id)
    references public.homework_assignees(homework_id, student_id) on delete cascade
);

create table public.homework_chapter_progress (
  homework_id uuid not null,
  item_id uuid not null,
  student_id uuid not null,
  reviewed_at timestamptz not null default now(),
  primary key (homework_id, item_id, student_id),
  foreign key (homework_id, item_id)
    references public.homework_items(homework_id, id) on delete cascade,
  foreign key (homework_id, student_id)
    references public.homework_assignees(homework_id, student_id) on delete cascade
);

create index exercises_coach_updated_idx on public.exercises (coach_id, updated_at desc);
create index exercises_tags_idx on public.exercises using gin (tags);
create index homeworks_coach_due_idx on public.homeworks (coach_id, due_at);
create index homework_items_exercise_idx on public.homework_items (exercise_id) where exercise_id is not null;
create index homework_items_chapter_idx on public.homework_items (chapter_id) where chapter_id is not null;
create index homework_assignees_student_status_idx on public.homework_assignees (student_id, status);
create index exercise_attempts_student_idx on public.exercise_attempts (student_id, homework_id);

alter table public.exercises enable row level security;
alter table public.exercise_solutions enable row level security;
alter table public.homeworks enable row level security;
alter table public.homework_items enable row level security;
alter table public.homework_assignees enable row level security;
alter table public.exercise_attempts enable row level security;
alter table public.homework_chapter_progress enable row level security;

create policy exercises_coach_all on public.exercises for all to authenticated
  using (coach_id = auth.uid() and public.is_coach())
  with check (coach_id = auth.uid() and public.is_coach());
create policy exercises_assigned_student_read on public.exercises for select to authenticated
  using (
    exists (
      select 1
      from public.homework_items hi
      join public.homework_assignees ha on ha.homework_id = hi.homework_id
      where hi.exercise_id = exercises.id and ha.student_id = auth.uid()
    )
  );

create policy exercise_solutions_coach_all on public.exercise_solutions for all to authenticated
  using (
    exists (
      select 1 from public.exercises e
      where e.id = exercise_solutions.exercise_id and e.coach_id = auth.uid() and public.is_coach()
    )
  )
  with check (
    exists (
      select 1 from public.exercises e
      where e.id = exercise_solutions.exercise_id and e.coach_id = auth.uid() and public.is_coach()
    )
  );

create policy homeworks_coach_all on public.homeworks for all to authenticated
  using (coach_id = auth.uid() and public.is_coach())
  with check (coach_id = auth.uid() and public.is_coach());
create policy homeworks_assignee_read on public.homeworks for select to authenticated
  using (
    exists (
      select 1 from public.homework_assignees ha
      where ha.homework_id = homeworks.id and ha.student_id = auth.uid()
    )
  );

create policy homework_items_coach_all on public.homework_items for all to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_items.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  )
  with check (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_items.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
    and (
      (
        homework_items.item_type = 'exercise'
        and exists (
          select 1 from public.exercises e
          where e.id = homework_items.exercise_id and e.coach_id = auth.uid()
        )
      )
      or (
        homework_items.item_type = 'chapter'
        and exists (
          select 1
          from public.chapters c
          join public.studies s on s.id = c.study_id
          where c.id = homework_items.chapter_id and s.owner_id = auth.uid()
        )
      )
    )
  );
create policy homework_items_assignee_read on public.homework_items for select to authenticated
  using (
    exists (
      select 1 from public.homework_assignees ha
      where ha.homework_id = homework_items.homework_id and ha.student_id = auth.uid()
    )
  );

create policy homework_assignees_coach_read on public.homework_assignees for select to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_assignees.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  );
create policy homework_assignees_coach_insert on public.homework_assignees for insert to authenticated
  with check (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_assignees.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
    and exists (
      select 1 from public.profiles p where p.id = homework_assignees.student_id and p.role = 'student'
    )
  );
create policy homework_assignees_coach_update on public.homework_assignees for update to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_assignees.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  )
  with check (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_assignees.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  );
create policy homework_assignees_coach_delete on public.homework_assignees for delete to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_assignees.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  );
create policy homework_assignees_student_read on public.homework_assignees for select to authenticated
  using (student_id = auth.uid());

create policy exercise_attempts_coach_read on public.exercise_attempts for select to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = exercise_attempts.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  );
create policy exercise_attempts_student_read on public.exercise_attempts for select to authenticated
  using (student_id = auth.uid());

create policy homework_chapter_progress_coach_read on public.homework_chapter_progress for select to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_chapter_progress.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
  );
create policy homework_chapter_progress_student_read on public.homework_chapter_progress for select to authenticated
  using (student_id = auth.uid());

create policy demo_no_delete_exercises on public.exercises as restrictive for delete to authenticated
  using (not public.is_demo());
create policy demo_no_delete_exercise_solutions on public.exercise_solutions as restrictive for delete to authenticated
  using (not public.is_demo());
create policy demo_no_delete_homeworks on public.homeworks as restrictive for delete to authenticated
  using (not public.is_demo());
create policy demo_no_delete_homework_items on public.homework_items as restrictive for delete to authenticated
  using (not public.is_demo());
create policy demo_no_delete_homework_assignees on public.homework_assignees as restrictive for delete to authenticated
  using (not public.is_demo());

revoke all on public.exercises, public.exercise_solutions, public.homeworks,
  public.homework_items, public.homework_assignees, public.exercise_attempts,
  public.homework_chapter_progress from anon;
grant select, insert, update, delete on public.exercises to authenticated;
grant select, insert, update, delete on public.exercise_solutions to authenticated;
grant select, insert, update, delete on public.homeworks to authenticated;
grant select, insert, update, delete on public.homework_items to authenticated;
revoke all on public.homework_assignees from authenticated;
grant select, delete on public.homework_assignees to authenticated;
grant insert (homework_id, student_id) on public.homework_assignees to authenticated;
grant update (coach_feedback) on public.homework_assignees to authenticated;
grant select on public.exercise_attempts, public.homework_chapter_progress to authenticated;
revoke insert, update, delete on public.exercise_attempts, public.homework_chapter_progress from authenticated;

create or replace function public.submit_exercise_move(
  p_homework_id uuid,
  p_item_id uuid,
  p_move text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_student_id uuid := auth.uid();
  v_item public.homework_items%rowtype;
  v_attempt public.exercise_attempts%rowtype;
  v_solution record;
  v_line jsonb;
  v_matching_line jsonb;
  v_progress integer;
  v_accepted_moves jsonb;
  v_reply text;
  v_wrong_moves integer;
  v_solved boolean := false;
  v_accept_mate boolean := false;
  v_mate_move boolean := false;
begin
  if v_student_id is null or not exists (
    select 1 from public.profiles p where p.id = v_student_id and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.homework_assignees ha
    where ha.homework_id = p_homework_id and ha.student_id = v_student_id
  ) then
    raise exception 'Homework is not assigned to this student.' using errcode = '42501';
  end if;

  select * into v_item
  from public.homework_items hi
  where hi.id = p_item_id and hi.homework_id = p_homework_id;
  if not found or v_item.item_type <> 'exercise' then
    raise exception 'Exercise item does not belong to this homework.' using errcode = '42501';
  end if;

  select es.lines, es.checkmate_moves, es.accept_any_checkmate, es.explanation
  into v_solution
  from public.exercise_solutions es
  where es.exercise_id = v_item.exercise_id;
  if not found then
    raise exception 'Exercise solution is unavailable.' using errcode = 'P0002';
  end if;

  insert into public.exercise_attempts (homework_id, item_id, student_id)
  values (p_homework_id, p_item_id, v_student_id)
  on conflict (homework_id, item_id, student_id) do nothing;
  select * into v_attempt
  from public.exercise_attempts ea
  where ea.homework_id = p_homework_id and ea.item_id = p_item_id and ea.student_id = v_student_id
  for update;

  if v_attempt.status in ('solved', 'gave_up') then
    return jsonb_build_object(
      'correct', true,
      'solved', true,
      'already_finished', true,
      'explanation', v_solution.explanation,
      'solution', case when v_attempt.status = 'gave_up' then v_solution.lines else null end
    );
  end if;

  v_progress := jsonb_array_length(v_attempt.accepted_moves);
  v_accept_mate := coalesce(v_solution.accept_any_checkmate, false);

  if p_move is not null and p_move ~ '^[a-h][1-8][a-h][1-8][qrbn]?$' and v_accept_mate then
    select exists (
      select 1
      from jsonb_array_elements(coalesce(v_solution.checkmate_moves, '[]'::jsonb)) as candidate(value)
      where candidate.value -> 'prefix' = v_attempt.accepted_moves
        and (candidate.value -> 'moves') ? p_move
    ) into v_mate_move;
  end if;

  if not v_mate_move and p_move is not null and p_move ~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then
    for v_line in select value from jsonb_array_elements(v_solution.lines) as solutions(value)
    loop
      if jsonb_typeof(v_line) = 'array'
        and jsonb_array_length(v_line) > v_progress
        and v_line -> v_progress = to_jsonb(p_move)
        and coalesce(
          (
            select jsonb_agg(prefix.value order by prefix.ordinality)
            from jsonb_array_elements(v_line) with ordinality as prefix(value, ordinality)
            where prefix.ordinality <= v_progress
          ),
          '[]'::jsonb
        ) = v_attempt.accepted_moves
      then
        v_matching_line := v_line;
        exit;
      end if;
    end loop;
  end if;

  if v_mate_move then
    v_accepted_moves := v_attempt.accepted_moves || jsonb_build_array(p_move);
    v_wrong_moves := v_attempt.wrong_moves;
    v_solved := true;
    v_reply := null;
  elsif v_matching_line is null then
    v_wrong_moves := v_attempt.wrong_moves + 1;
    update public.exercise_attempts
    set moves_played = moves_played || jsonb_build_array(p_move),
        wrong_moves = v_wrong_moves,
        time_spent_seconds = greatest(0, floor(extract(epoch from (now() - started_at)))::integer),
        updated_at = now()
    where id = v_attempt.id;

    update public.homework_assignees
    set status = case when status = 'assigned' then 'in_progress' else status end,
        started_at = coalesce(started_at, now()),
        updated_at = now()
    where homework_id = p_homework_id and student_id = v_student_id;

    return jsonb_build_object('correct', false, 'solved', false, 'wrong_moves', v_wrong_moves);
  else
    v_accepted_moves := v_attempt.accepted_moves || jsonb_build_array(p_move);
    v_reply := v_matching_line ->> (v_progress + 1);
    if v_reply is not null then
      v_accepted_moves := v_accepted_moves || jsonb_build_array(v_reply);
    end if;
    v_solved := jsonb_array_length(v_matching_line) <= jsonb_array_length(v_accepted_moves);
    v_wrong_moves := v_attempt.wrong_moves;
  end if;

  update public.exercise_attempts
  set moves_played = moves_played || jsonb_build_array(p_move),
      accepted_moves = v_accepted_moves,
      wrong_moves = v_wrong_moves,
      status = case when v_solved then 'solved' else 'in_progress' end,
      completed_at = case when v_solved then now() else null end,
      time_spent_seconds = greatest(0, floor(extract(epoch from (now() - started_at)))::integer),
      updated_at = now()
  where id = v_attempt.id;

  update public.homework_assignees
  set status = case when status = 'assigned' then 'in_progress' else status end,
      started_at = coalesce(started_at, now()),
      updated_at = now()
  where homework_id = p_homework_id and student_id = v_student_id;

  return jsonb_build_object(
    'correct', true,
    'solved', v_solved,
    'automatic_reply', v_reply,
    'wrong_moves', v_wrong_moves,
    'explanation', case when v_solved then v_solution.explanation else null end
  );
end;
$$;

create or replace function public.request_exercise_hint(
  p_homework_id uuid,
  p_item_id uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_student_id uuid := auth.uid();
  v_item public.homework_items%rowtype;
  v_hint text;
  v_attempt public.exercise_attempts%rowtype;
begin
  if v_student_id is null or not exists (
    select 1 from public.profiles p where p.id = v_student_id and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.homework_assignees ha
    where ha.homework_id = p_homework_id and ha.student_id = v_student_id
  ) then
    raise exception 'Homework is not assigned to this student.' using errcode = '42501';
  end if;
  select * into v_item from public.homework_items hi
  where hi.id = p_item_id and hi.homework_id = p_homework_id;
  if not found or v_item.item_type <> 'exercise' then
    raise exception 'Exercise item does not belong to this homework.' using errcode = '42501';
  end if;
  select es.hint into v_hint from public.exercise_solutions es where es.exercise_id = v_item.exercise_id;
  if not found then
    raise exception 'Exercise solution is unavailable.' using errcode = 'P0002';
  end if;

  insert into public.exercise_attempts (homework_id, item_id, student_id)
  values (p_homework_id, p_item_id, v_student_id)
  on conflict (homework_id, item_id, student_id) do nothing;
  select * into v_attempt from public.exercise_attempts ea
  where ea.homework_id = p_homework_id and ea.item_id = p_item_id and ea.student_id = v_student_id
  for update;
  if v_attempt.status <> 'in_progress' then
    return jsonb_build_object('hint', null, 'hints_used', v_attempt.hints_used);
  end if;

  update public.exercise_attempts
  set hints_used = hints_used + 1, updated_at = now()
  where id = v_attempt.id
  returning * into v_attempt;
  return jsonb_build_object('hint', v_hint, 'hints_used', v_attempt.hints_used);
end;
$$;

create or replace function public.give_up_exercise(
  p_homework_id uuid,
  p_item_id uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_student_id uuid := auth.uid();
  v_item public.homework_items%rowtype;
  v_attempt public.exercise_attempts%rowtype;
  v_solution record;
begin
  if v_student_id is null or not exists (
    select 1 from public.profiles p where p.id = v_student_id and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.homework_assignees ha
    where ha.homework_id = p_homework_id and ha.student_id = v_student_id
  ) then
    raise exception 'Homework is not assigned to this student.' using errcode = '42501';
  end if;
  select * into v_item from public.homework_items hi
  where hi.id = p_item_id and hi.homework_id = p_homework_id;
  if not found or v_item.item_type <> 'exercise' then
    raise exception 'Exercise item does not belong to this homework.' using errcode = '42501';
  end if;
  select es.lines, es.explanation into v_solution
  from public.exercise_solutions es where es.exercise_id = v_item.exercise_id;
  if not found then
    raise exception 'Exercise solution is unavailable.' using errcode = 'P0002';
  end if;

  select * into v_attempt from public.exercise_attempts ea
  where ea.homework_id = p_homework_id and ea.item_id = p_item_id and ea.student_id = v_student_id
  for update;
  if not found then
    raise exception 'Try the exercise at least three times before giving up.' using errcode = '42501';
  end if;
  if v_attempt.status = 'solved' then
    return jsonb_build_object('given_up', false, 'solved', true, 'solution', v_solution.lines, 'explanation', v_solution.explanation);
  end if;
  if v_attempt.status = 'gave_up' then
    return jsonb_build_object('given_up', true, 'solution', v_solution.lines, 'explanation', v_solution.explanation);
  end if;
  if v_attempt.wrong_moves < 3 then
    raise exception 'Show solution unlocks after three wrong moves.' using errcode = '42501';
  end if;

  update public.exercise_attempts
  set status = 'gave_up',
      completed_at = now(),
      time_spent_seconds = greatest(0, floor(extract(epoch from (now() - started_at)))::integer),
      updated_at = now()
  where id = v_attempt.id;
  update public.homework_assignees
  set status = case when status = 'assigned' then 'in_progress' else status end,
      started_at = coalesce(started_at, now()),
      updated_at = now()
  where homework_id = p_homework_id and student_id = v_student_id;

  return jsonb_build_object('given_up', true, 'solution', v_solution.lines, 'explanation', v_solution.explanation);
end;
$$;

create or replace function public.mark_chapter_reviewed(
  p_homework_id uuid,
  p_item_id uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_student_id uuid := auth.uid();
  v_item public.homework_items%rowtype;
begin
  if v_student_id is null or not exists (
    select 1 from public.profiles p where p.id = v_student_id and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.homework_assignees ha
    where ha.homework_id = p_homework_id and ha.student_id = v_student_id
  ) then
    raise exception 'Homework is not assigned to this student.' using errcode = '42501';
  end if;
  select * into v_item from public.homework_items hi
  where hi.id = p_item_id and hi.homework_id = p_homework_id;
  if not found or v_item.item_type <> 'chapter' then
    raise exception 'Chapter item does not belong to this homework.' using errcode = '42501';
  end if;

  insert into public.homework_chapter_progress (homework_id, item_id, student_id)
  values (p_homework_id, p_item_id, v_student_id)
  on conflict (homework_id, item_id, student_id) do update set reviewed_at = now();
  update public.homework_assignees
  set status = case when status = 'assigned' then 'in_progress' else status end,
      started_at = coalesce(started_at, now()),
      updated_at = now()
  where homework_id = p_homework_id and student_id = v_student_id;
  return jsonb_build_object('reviewed', true, 'reviewed_at', now());
end;
$$;

create or replace function public.finish_homework(
  p_homework_id uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_student_id uuid := auth.uid();
  v_assignee public.homework_assignees%rowtype;
  v_is_complete boolean;
begin
  if v_student_id is null or not exists (
    select 1 from public.profiles p where p.id = v_student_id and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  select * into v_assignee from public.homework_assignees ha
  where ha.homework_id = p_homework_id and ha.student_id = v_student_id
  for update;
  if not found then
    raise exception 'Homework is not assigned to this student.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.homework_items hi where hi.homework_id = p_homework_id) then
    return jsonb_build_object('completed', false, 'reason', 'Homework has no items.');
  end if;

  select not exists (
    select 1
    from public.homework_items hi
    where hi.homework_id = p_homework_id
      and (
        (hi.item_type = 'exercise' and not exists (
          select 1 from public.exercise_attempts ea
          where ea.homework_id = p_homework_id and ea.item_id = hi.id
            and ea.student_id = v_student_id and ea.status in ('solved', 'gave_up')
        ))
        or
        (hi.item_type = 'chapter' and not exists (
          select 1 from public.homework_chapter_progress hp
          where hp.homework_id = p_homework_id and hp.item_id = hi.id
            and hp.student_id = v_student_id
        ))
      )
  ) into v_is_complete;

  if v_is_complete then
    update public.homework_assignees
    set status = case when status = 'reviewed' then 'reviewed' else 'completed' end,
        completed_at = coalesce(completed_at, now()),
        started_at = coalesce(started_at, now()),
        updated_at = now()
    where homework_id = p_homework_id and student_id = v_student_id;
  end if;
  return jsonb_build_object('completed', v_is_complete);
end;
$$;

revoke all on function public.submit_exercise_move(uuid, uuid, text) from public, anon;
revoke all on function public.request_exercise_hint(uuid, uuid) from public, anon;
revoke all on function public.give_up_exercise(uuid, uuid) from public, anon;
revoke all on function public.mark_chapter_reviewed(uuid, uuid) from public, anon;
revoke all on function public.finish_homework(uuid) from public, anon;
grant execute on function public.submit_exercise_move(uuid, uuid, text) to authenticated;
grant execute on function public.request_exercise_hint(uuid, uuid) to authenticated;
grant execute on function public.give_up_exercise(uuid, uuid) to authenticated;
grant execute on function public.mark_chapter_reviewed(uuid, uuid) to authenticated;
grant execute on function public.finish_homework(uuid) to authenticated;