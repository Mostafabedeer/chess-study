-- Run in the Supabase SQL Editor after migrations 0019–0025, using a non-production project.
-- Replace the four values below with profile IDs for a coach, two students, and another coach.
begin;
set local app.test_coach_id = '00000000-0000-4000-8000-000000000001';
set local app.test_student_id = '00000000-0000-4000-8000-000000000002';
set local app.test_other_student_id = '00000000-0000-4000-8000-000000000003';
set local app.test_other_coach_id = '00000000-0000-4000-8000-000000000004';

do $$
declare
  v_coach uuid := current_setting('app.test_coach_id')::uuid;
  v_student uuid := current_setting('app.test_student_id')::uuid;
  v_other_student uuid := current_setting('app.test_other_student_id')::uuid;
  v_other_coach uuid := current_setting('app.test_other_coach_id')::uuid;
begin
  if not exists (select 1 from public.profiles where id = v_coach and role = 'coach') then
    raise exception 'The configured test coach profile does not exist.';
  end if;
  if not exists (select 1 from public.profiles where id = v_student and role = 'student') then
    raise exception 'The configured test student profile does not exist.';
  end if;
  if not exists (select 1 from public.profiles where id = v_other_student and role = 'student') then
    raise exception 'The configured second student profile does not exist.';
  end if;
  if not exists (select 1 from public.profiles where id = v_other_coach and role = 'coach') then
    raise exception 'The configured second coach profile does not exist.';
  end if;
end;
$$;

insert into public.exercises (id, coach_id, fen, title, question, tags, difficulty, start_move_index)
values
  (
    '29000000-0000-4000-8000-000000000001',
    current_setting('app.test_coach_id')::uuid,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'SQL test give-up exercise',
    'White to move. Find the best move.',
    array['Test'],
    2,
    null
  ),
  (
    '29000000-0000-4000-8000-000000000002',
    current_setting('app.test_coach_id')::uuid,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'SQL test solution exercise',
    'White to move. Find the best move.',
    array['Test'],
    2,
    1
  ),
  (
    '29000000-0000-4000-8000-000000000003',
    current_setting('app.test_coach_id')::uuid,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'SQL test unassigned exercise',
    'White to move. Find the best move.',
    array['Test'],
    2,
    null
  );

insert into public.exercise_solutions (exercise_id, lines, hint, explanation)
values
  ('29000000-0000-4000-8000-000000000001', '[["e2e4","e7e5","d2d4"]]'::jsonb, 'Look at the center.', 'Central control.'),
  ('29000000-0000-4000-8000-000000000002', '[["e2e4","e7e5","d2d4"]]'::jsonb, 'Look at the center.', 'Central control.');

insert into public.homeworks (id, coach_id, title)
values
  ('29000000-0000-4000-8000-000000000011', current_setting('app.test_coach_id')::uuid, 'SQL test homework'),
  ('29000000-0000-4000-8000-000000000012', current_setting('app.test_coach_id')::uuid, 'SQL test unassigned homework');

insert into public.studies (id, owner_id, title)
values (
  '29000000-0000-4000-8000-000000000031',
  current_setting('app.test_coach_id')::uuid,
  'SQL test homework-only study'
);

insert into public.chapters (id, study_id, title, pgn)
values (
  '29000000-0000-4000-8000-000000000032',
  '29000000-0000-4000-8000-000000000031',
  'SQL test assigned chapter',
  '1. e4 e5 *'
);

insert into public.homework_items (id, homework_id, item_type, exercise_id, position, chapter_id)
values
  ('29000000-0000-4000-8000-000000000021', '29000000-0000-4000-8000-000000000011', 'exercise', '29000000-0000-4000-8000-000000000001', 0, null),
  ('29000000-0000-4000-8000-000000000022', '29000000-0000-4000-8000-000000000011', 'exercise', '29000000-0000-4000-8000-000000000002', 1, null),
  ('29000000-0000-4000-8000-000000000023', '29000000-0000-4000-8000-000000000012', 'exercise', '29000000-0000-4000-8000-000000000003', 0, null),
  ('29000000-0000-4000-8000-000000000024', '29000000-0000-4000-8000-000000000011', 'chapter', null, 2, '29000000-0000-4000-8000-000000000032'),
  ('29000000-0000-4000-8000-000000000025', '29000000-0000-4000-8000-000000000011', 'exercise', '29000000-0000-4000-8000-000000000002', 3, null);

insert into public.homework_assignees (homework_id, student_id)
values
  ('29000000-0000-4000-8000-000000000011', current_setting('app.test_student_id')::uuid),
  ('29000000-0000-4000-8000-000000000012', current_setting('app.test_other_student_id')::uuid);

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('app.test_student_id'), true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', current_setting('app.test_student_id'), 'role', 'authenticated')::text,
  true
);

do $$
declare
  v_result jsonb;
  v_start_moves jsonb;
  v_wrong_count integer;
  v_hints_used integer;
  v_time_spent integer;
  v_accepted_count integer;
  v_assignment_status text;
  v_chapter_title text;
  v_chapter_pgn text;
begin
  if exists (
    select 1 from public.exercise_solutions
    where exercise_id = '29000000-0000-4000-8000-000000000001'
  ) then
    raise exception 'A student can read exercise_solutions.';
  end if;

  v_start_moves := public.get_student_exercise_start_moves(
    '29000000-0000-4000-8000-000000000011'
  );
  if v_start_moves -> '29000000-0000-4000-8000-000000000022' is distinct from '["e2e4"]'::jsonb
    or v_start_moves -> '29000000-0000-4000-8000-000000000025' is distinct from '["e2e4"]'::jsonb
    or v_start_moves ? '29000000-0000-4000-8000-000000000021' then
    raise exception 'The start-move preview did not expose only the selected prefix: %', v_start_moves;
  end if;

  begin
    perform public.request_exercise_hint(
      '29000000-0000-4000-8000-000000000012',
      '29000000-0000-4000-8000-000000000023'
    );
    raise exception 'An unassigned student unexpectedly called a homework function.';
  exception when insufficient_privilege then
    null;
  end;

  v_result := public.request_exercise_hint(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021'
  );
  if v_result ->> 'hint' is distinct from 'Look at the center.'
    or v_result ->> 'hints_used' is distinct from '1' then
    raise exception 'The hint response or counter was unexpected: %', v_result;
  end if;
  select hints_used into v_hints_used from public.exercise_attempts
  where homework_id = '29000000-0000-4000-8000-000000000011'
    and item_id = '29000000-0000-4000-8000-000000000021';
  select status into v_assignment_status from public.homework_assignees
  where homework_id = '29000000-0000-4000-8000-000000000011'
    and student_id = current_setting('app.test_student_id')::uuid;
  if v_hints_used is distinct from 1 or v_assignment_status is distinct from 'assigned' then
    raise exception 'A hint should only increment its counter; hints %, assignment status %.',
      v_hints_used, v_assignment_status;
  end if;

  if public.get_student_exercise_hint(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021'
  ) is distinct from 'Look at the center.' then
    raise exception 'A previously requested hint could not be restored.';
  end if;

  v_result := public.record_homework_visible_time(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021',
    15
  );
  if v_result ->> 'time_spent_seconds' is distinct from '15' then
    raise exception 'Visible exercise time did not accumulate: %', v_result;
  end if;

  begin
    perform public.record_homework_visible_time(
      '29000000-0000-4000-8000-000000000012',
      '29000000-0000-4000-8000-000000000023',
      10
    );
    raise exception 'An unassigned student unexpectedly recorded exercise time.';
  exception when insufficient_privilege then
    null;
  end;

  if exists (
    select 1 from public.chapters
    where id = '29000000-0000-4000-8000-000000000032'
  ) then
    raise exception 'A homework chapter exposed its study through direct chapter access.';
  end if;
  select chapter_title, pgn into v_chapter_title, v_chapter_pgn
  from public.get_homework_chapter_for_student(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000024'
  );
  if v_chapter_title is distinct from 'SQL test assigned chapter'
    or v_chapter_pgn is distinct from '1. e4 e5 *' then
    raise exception 'The assigned chapter RPC returned unexpected data: %, %.',
      v_chapter_title, v_chapter_pgn;
  end if;

  perform set_config('request.jwt.claim.sub', current_setting('app.test_other_student_id'), true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', current_setting('app.test_other_student_id'), 'role', 'authenticated')::text,
    true
  );
  begin
    perform public.get_homework_chapter_for_student(
      '29000000-0000-4000-8000-000000000011',
      '29000000-0000-4000-8000-000000000024'
    );
    raise exception 'A different student unexpectedly read the assigned chapter.';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.get_student_exercise_start_moves(
      '29000000-0000-4000-8000-000000000011'
    );
    raise exception 'A different student unexpectedly read the start-move preview.';
  exception when insufficient_privilege then
    null;
  end;
  perform set_config('request.jwt.claim.sub', current_setting('app.test_student_id'), true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', current_setting('app.test_student_id'), 'role', 'authenticated')::text,
    true
  );

  begin
    perform public.record_homework_visible_time(
      '29000000-0000-4000-8000-000000000011',
      '29000000-0000-4000-8000-000000000021',
      61
    );
    raise exception 'Visible time accepted a value over sixty seconds.';
  exception when invalid_parameter_value then
    null;
  end;

  v_result := public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021',
    'a1a1'
  );
  if v_result ->> 'correct' is distinct from 'false'
    or v_result ? 'solution' or v_result ? 'explanation' then
    raise exception 'A wrong move returned an unexpected response: %', v_result;
  end if;
  select wrong_moves into v_wrong_count from public.exercise_attempts
  where homework_id = '29000000-0000-4000-8000-000000000011'
    and item_id = '29000000-0000-4000-8000-000000000021';
  if v_wrong_count is distinct from 1 then
    raise exception 'Wrong move counter should be one; it is %.', v_wrong_count;
  end if;
  select time_spent_seconds into v_time_spent from public.exercise_attempts
  where homework_id = '29000000-0000-4000-8000-000000000011'
    and item_id = '29000000-0000-4000-8000-000000000021';
  if v_time_spent < 15 then
    raise exception 'Submitting a move reset cumulative visible time to % seconds.', v_time_spent;
  end if;
  select status into v_assignment_status from public.homework_assignees
  where homework_id = '29000000-0000-4000-8000-000000000011'
    and student_id = current_setting('app.test_student_id')::uuid;
  if v_assignment_status is distinct from 'in_progress' then
    raise exception 'Submitting a move should start homework; assignment status is %.',
      v_assignment_status;
  end if;

  begin
    perform public.give_up_exercise(
      '29000000-0000-4000-8000-000000000011',
      '29000000-0000-4000-8000-000000000021'
    );
    raise exception 'Give up unexpectedly succeeded before three wrong moves.';
  exception when insufficient_privilege then
    null;
  end;

  perform public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021',
    'b1b2'
  );
  perform public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021',
    'c1c2'
  );
  v_result := public.give_up_exercise(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000021'
  );
  if v_result ->> 'given_up' is distinct from 'true' or not (v_result ? 'solution') then
    raise exception 'The solution was not returned after three wrong moves: %', v_result;
  end if;

  v_result := public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000022',
    'e7e5'
  );
  if v_result ->> 'correct' is distinct from 'true'
    or v_result ->> 'automatic_reply' is distinct from 'd2d4'
    or v_result ->> 'solved' is distinct from 'true'
    or v_result ->> 'explanation' is distinct from 'Central control.' then
    raise exception 'The selected move was not the first move checked from the preview position: %', v_result;
  end if;
  select jsonb_array_length(accepted_moves) into v_accepted_count
  from public.exercise_attempts
  where homework_id = '29000000-0000-4000-8000-000000000011'
    and item_id = '29000000-0000-4000-8000-000000000022';
  if v_accepted_count is distinct from 2 then
    raise exception 'The exercise did not save only the moves played from the selected start position.';
  end if;

  perform public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000025',
    'a1a1'
  );
  perform public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000025',
    'b1b2'
  );
  perform public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000025',
    'c1c2'
  );
  v_result := public.give_up_exercise(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000025'
  );
  if v_result -> 'solution' is distinct from '[ ["e7e5", "d2d4"] ]'::jsonb then
    raise exception 'Giving up exposed the preview prefix instead of only the remaining solution: %', v_result;
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', current_setting('app.test_other_coach_id'), true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', current_setting('app.test_other_coach_id'), 'role', 'authenticated')::text,
  true
);
do $$
begin
  if exists (
    select 1 from public.exercises
    where id = '29000000-0000-4000-8000-000000000001'
  ) then
    raise exception 'Another coach can see this coach''s exercise.';
  end if;
end;
$$;

reset role;
rollback;