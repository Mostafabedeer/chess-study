-- Run in the Supabase SQL Editor after migrations 0019–0023, using a non-production project.
-- Replace the four values with profile IDs for a coach, two students, and another coach.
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
  if not exists (select 1 from public.profiles where id = v_coach and role = 'coach' and not is_demo) then
    raise exception 'Use a non-demo coach profile for this test.';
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
  if exists (
    select 1
    from public.invites i
    join auth.users u on lower(u.email) = lower(i.email)
    where i.invited_by = v_coach
      and i.accepted_at is not null
      and u.id = v_other_student
  ) then
    raise exception 'Choose a second student who was not invited by the test coach.';
  end if;
  if not exists (select 1 from auth.users where id = v_student and email is not null)
    or not exists (select 1 from auth.users where id = v_other_student and email is not null) then
    raise exception 'Both test students must have an email address.';
  end if;
end;
$$;

insert into public.invites (id, email, full_name, invited_by, accepted_at, expires_at)
select
  '29000000-0000-4000-8000-000000000061',
  u.email,
  p.full_name,
  current_setting('app.test_coach_id')::uuid,
  now(),
  now() + interval '1 day'
from auth.users u
join public.profiles p on p.id = u.id
where u.id = current_setting('app.test_student_id')::uuid;

insert into public.invites (id, email, full_name, invited_by, accepted_at, expires_at)
select
  '29000000-0000-4000-8000-000000000062',
  u.email,
  p.full_name,
  current_setting('app.test_other_coach_id')::uuid,
  now(),
  now() + interval '1 day'
from auth.users u
join public.profiles p on p.id = u.id
where u.id = current_setting('app.test_other_student_id')::uuid;

insert into public.exercises (id, coach_id, fen, title, question, tags, difficulty)
values (
  '29000000-0000-4000-8000-000000000051',
  current_setting('app.test_coach_id')::uuid,
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  'Prompt 30 workflow test',
  'White to move. Find the best move.',
  array['Test'],
  2
);

insert into public.exercise_solutions (exercise_id, lines, hint, explanation)
values (
  '29000000-0000-4000-8000-000000000051',
  '[ ["e2e4", "e7e5"] ]'::jsonb,
  'Look at the center.',
  'Control the center.'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('app.test_coach_id'), true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', current_setting('app.test_coach_id'), 'role', 'authenticated')::text,
  true
);

do $$
declare
  v_result jsonb;
  v_homework_id uuid;
  v_item_id uuid;
  v_count integer;
  v_status text;
begin
  if not public.is_homework_student(current_setting('app.test_student_id')::uuid)
    or public.is_homework_student(current_setting('app.test_other_student_id')::uuid) then
    raise exception 'Accepted invitations did not establish the expected coach/student relationship.';
  end if;
  if not exists (
    select 1 from public.list_coach_homework_students()
    where id = current_setting('app.test_student_id')::uuid
  ) or exists (
    select 1 from public.list_coach_homework_students()
    where id = current_setting('app.test_other_student_id')::uuid
  ) then
    raise exception 'The homework student list is not scoped to the current coach.';
  end if;

  v_result := public.save_coach_homework(
    null,
    'Prompt 30 draft test',
    'Draft instructions',
    null,
    'UTC',
    '[{"item_type":"exercise","exercise_id":"29000000-0000-4000-8000-000000000051"}]'::jsonb,
    array[current_setting('app.test_student_id')::uuid],
    false
  );
  v_homework_id := (v_result ->> 'id')::uuid;
  perform set_config('app.test_homework_id', v_homework_id::text, true);

  if v_result ->> 'is_draft' is distinct from 'true'
    or exists (select 1 from public.homework_assignees where homework_id = v_homework_id)
    or not exists (
      select 1 from public.homework_draft_students
      where homework_id = v_homework_id
        and student_id = current_setting('app.test_student_id')::uuid
    ) then
    raise exception 'Saving a draft should save its selected students without assigning them.';
  end if;

  perform set_config('request.jwt.claim.sub', current_setting('app.test_student_id'), true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', current_setting('app.test_student_id'), 'role', 'authenticated')::text,
    true
  );
  select count(*) into v_count from public.homeworks where id = v_homework_id;
  if v_count <> 0 then
    raise exception 'A student can read an unassigned draft.';
  end if;
  select count(*) into v_count from public.homework_draft_students where homework_id = v_homework_id;
  if v_count <> 0 then
    raise exception 'A student can read draft student selections.';
  end if;

  perform set_config('request.jwt.claim.sub', current_setting('app.test_coach_id'), true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', current_setting('app.test_coach_id'), 'role', 'authenticated')::text,
    true
  );

  select id into v_item_id from public.homework_items where homework_id = v_homework_id;
  perform set_config('app.test_item_id', v_item_id::text, true);

  v_result := public.save_coach_homework(
    v_homework_id,
    'Prompt 30 assigned test',
    'Published instructions',
    now() + interval '1 day',
    'UTC',
    jsonb_build_array(jsonb_build_object('id', v_item_id, 'item_type', 'exercise')),
    array[current_setting('app.test_student_id')::uuid],
    true
  );
  if v_result ->> 'is_draft' is distinct from 'false'
    or not exists (select 1 from public.homework_assignees where homework_id = v_homework_id)
    or exists (select 1 from public.homework_draft_students where homework_id = v_homework_id) then
    raise exception 'Assigning a draft should publish it and create assignees.';
  end if;

  begin
    perform public.save_coach_homework(
      null,
      'Prompt 30 invalid student test',
      '',
      now() + interval '1 day',
      'UTC',
      '[{"item_type":"exercise","exercise_id":"29000000-0000-4000-8000-000000000051"}]'::jsonb,
      array[
        current_setting('app.test_student_id')::uuid,
        current_setting('app.test_other_student_id')::uuid
      ],
      true
    );
    raise exception 'The coach assigned a student invited by another coach.' using errcode = 'P0001';
  exception when insufficient_privilege then
    null;
  end;
  if exists (select 1 from public.homeworks where title = 'Prompt 30 invalid student test') then
    raise exception 'A rejected assignment left partial homework data.';
  end if;

  begin
    insert into public.homework_assignees (homework_id, student_id)
    values (v_homework_id, current_setting('app.test_other_student_id')::uuid);
    raise exception 'RLS allowed a coach to insert another coach''s student.' using errcode = 'P0001';
  exception when insufficient_privilege then
    null;
  end;

  perform public.record_homework_reminder(v_homework_id, current_setting('app.test_student_id')::uuid);
  if not exists (
    select 1 from public.homework_assignees
    where homework_id = v_homework_id
      and student_id = current_setting('app.test_student_id')::uuid
      and last_reminded_at is not null
  ) then
    raise exception 'The reminder timestamp was not recorded.';
  end if;

  perform set_config('request.jwt.claim.sub', current_setting('app.test_other_coach_id'), true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', current_setting('app.test_other_coach_id'), 'role', 'authenticated')::text,
    true
  );

  begin
    perform public.save_coach_homework(
      v_homework_id,
      'Unauthorized edit',
      '',
      now() + interval '2 days',
      'UTC',
      jsonb_build_array(jsonb_build_object('id', v_item_id, 'item_type', 'exercise')),
      array[current_setting('app.test_student_id')::uuid],
      true
    );
    raise exception 'Another coach unexpectedly edited homework.' using errcode = 'P0001';
  exception when insufficient_privilege then
    null;
  end;

  select count(*) into v_count from public.homeworks where id = v_homework_id;
  if v_count <> 0 then
    raise exception 'The other coach should not read this homework.';
  end if;
end;
$$;

reset role;
update public.homework_assignees
set status = 'completed', completed_at = now(), updated_at = now()
where homework_id = current_setting('app.test_homework_id')::uuid
  and student_id = current_setting('app.test_student_id')::uuid;

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('app.test_coach_id'), true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', current_setting('app.test_coach_id'), 'role', 'authenticated')::text,
  true
);

do $$
declare
  v_homework_id uuid := current_setting('app.test_homework_id')::uuid;
  v_status text;
  v_count integer;
begin
  select count(*) into v_count from public.homework_assignees
  where homework_id = v_homework_id
    and student_id = current_setting('app.test_student_id')::uuid
    and status = 'completed';
  if v_count <> 1 then
    raise exception 'Coach could not count the completed submission before review.';
  end if;

  perform public.mark_homework_reviewed(
    v_homework_id,
    current_setting('app.test_student_id')::uuid,
    'Good work.'
  );
  select status into v_status from public.homework_assignees
  where homework_id = v_homework_id
    and student_id = current_setting('app.test_student_id')::uuid;
  if v_status is distinct from 'reviewed' then
    raise exception 'Review did not change the assignment status.';
  end if;
  select count(*) into v_count from public.homework_assignees
  where homework_id = v_homework_id
    and student_id = current_setting('app.test_student_id')::uuid
    and status = 'completed';
  if v_count <> 0 then
    raise exception 'Reviewed submission was still counted as pending review.';
  end if;
end;
$$;

reset role;
insert into public.exercise_attempts (homework_id, item_id, student_id, moves_played)
values (
  current_setting('app.test_homework_id')::uuid,
  current_setting('app.test_item_id')::uuid,
  current_setting('app.test_student_id')::uuid,
  '["e2e4"]'::jsonb
);

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('app.test_coach_id'), true);
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', current_setting('app.test_coach_id'), 'role', 'authenticated')::text,
  true
);

do $$
declare
  v_homework_id uuid := current_setting('app.test_homework_id')::uuid;
  v_item_id uuid := current_setting('app.test_item_id')::uuid;
  v_result jsonb;
  v_count integer;
begin
  v_result := public.save_coach_homework(
    v_homework_id,
    'Prompt 30 assigned test',
    'Published instructions',
    now() + interval '1 day',
    'UTC',
    '[]'::jsonb,
    array[current_setting('app.test_student_id')::uuid],
    false
  );
  if v_result ->> 'needs_confirmation' is distinct from 'true' then
    raise exception 'Removing an attempted item should require confirmation.';
  end if;

  v_result := public.save_coach_homework(
    v_homework_id,
    'Prompt 30 assigned test',
    'Published instructions',
    now() + interval '1 day',
    'UTC',
    '[]'::jsonb,
    array[current_setting('app.test_student_id')::uuid],
    false,
    true
  );
  if v_result ->> 'needs_confirmation' is distinct from null then
    raise exception 'Confirmed removal unexpectedly requested confirmation.';
  end if;
  select count(*) into v_count from public.homework_items where id = v_item_id;
  if v_count <> 0 then
    raise exception 'The confirmed item removal did not occur.';
  end if;
  select count(*) into v_count from public.exercise_attempts where item_id = v_item_id;
  if v_count <> 0 then
    raise exception 'Removing the confirmed item did not clear its dependent attempt.';
  end if;
end;
$$;

rollback;