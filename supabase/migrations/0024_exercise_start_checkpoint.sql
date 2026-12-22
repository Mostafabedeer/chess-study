alter table public.exercises
  add column start_move_index integer
  check (start_move_index is null or start_move_index >= 0);

comment on column public.exercises.start_move_index is
  'Zero-based ply index of the move before which assigned students pause; null disables the checkpoint.';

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

  select es.lines, es.checkmate_moves, es.accept_any_checkmate, es.explanation,
    e.start_move_index
  into v_solution
  from public.exercise_solutions es
  join public.exercises e on e.id = es.exercise_id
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
    if v_reply is not null
      and jsonb_array_length(v_accepted_moves) = v_solution.start_move_index then
      v_reply := null;
    end if;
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