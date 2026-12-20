-- Run in the Supabase SQL Editor after migrations 0019 and 0020, using a non-production project.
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

insert into public.exercises (id, coach_id, fen, title, question, tags, difficulty)
values
  (
    '29000000-0000-4000-8000-000000000001',
    current_setting('app.test_coach_id')::uuid,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'SQL test give-up exercise',
    'White to move. Find the best move.',
    array['Test'],
    2
  ),
  (
    '29000000-0000-4000-8000-000000000002',
    current_setting('app.test_coach_id')::uuid,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'SQL test solution exercise',
    'White to move. Find the best move.',
    array['Test'],
    2
  ),
  (
    '29000000-0000-4000-8000-000000000003',
    current_setting('app.test_coach_id')::uuid,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'SQL test unassigned exercise',
    'White to move. Find the best move.',
    array['Test'],
    2
  );

insert into public.exercise_solutions (exercise_id, lines, hint, explanation)
values
  ('29000000-0000-4000-8000-000000000001', '[["e2e4","e7e5","d2d4"]]'::jsonb, 'Look at the center.', 'Central control.'),
  ('29000000-0000-4000-8000-000000000002', '[["e2e4","e7e5","d2d4"]]'::jsonb, 'Look at the center.', 'Central control.');

insert into public.homeworks (id, coach_id, title)
values
  ('29000000-0000-4000-8000-000000000011', current_setting('app.test_coach_id')::uuid, 'SQL test homework'),
  ('29000000-0000-4000-8000-000000000012', current_setting('app.test_coach_id')::uuid, 'SQL test unassigned homework');

insert into public.homework_items (id, homework_id, item_type, exercise_id, position)
values
  ('29000000-0000-4000-8000-000000000021', '29000000-0000-4000-8000-000000000011', 'exercise', '29000000-0000-4000-8000-000000000001', 0),
  ('29000000-0000-4000-8000-000000000022', '29000000-0000-4000-8000-000000000011', 'exercise', '29000000-0000-4000-8000-000000000002', 1),
  ('29000000-0000-4000-8000-000000000023', '29000000-0000-4000-8000-000000000012', 'exercise', '29000000-0000-4000-8000-000000000003', 0);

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
  v_wrong_count integer;
  v_hints_used integer;
  v_assignment_status text;
begin
  if exists (
    select 1 from public.exercise_solutions
    where exercise_id = '29000000-0000-4000-8000-000000000001'
  ) then
    raise exception 'A student can read exercise_solutions.';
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
    'e2e4'
  );
  if v_result ->> 'correct' is distinct from 'true'
    or v_result ->> 'automatic_reply' is distinct from 'e7e5'
    or v_result ->> 'solved' is distinct from 'false' then
    raise exception 'The correct move did not return its automatic reply: %', v_result;
  end if;
  v_result := public.submit_exercise_move(
    '29000000-0000-4000-8000-000000000011',
    '29000000-0000-4000-8000-000000000022',
    'd2d4'
  );
  if v_result ->> 'correct' is distinct from 'true'
    or v_result ->> 'solved' is distinct from 'true'
    or v_result ->> 'explanation' is distinct from 'Central control.' then
    raise exception 'The solved response did not include its explanation: %', v_result;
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