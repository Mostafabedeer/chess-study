create or replace function public.get_homework_chapter_for_student(
  p_homework_id uuid,
  p_item_id uuid
) returns table (
  chapter_id uuid,
  chapter_title text,
  study_id uuid,
  study_title text,
  pgn text,
  orientation text
)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;

  return query
  select c.id, c.title, s.id, s.title, c.pgn, c.orientation
  from public.homework_items hi
  join public.homeworks h on h.id = hi.homework_id
  join public.homework_assignees ha on ha.homework_id = h.id
  join public.chapters c on c.id = hi.chapter_id
  join public.studies s on s.id = c.study_id
  where hi.homework_id = p_homework_id
    and hi.id = p_item_id
    and hi.item_type = 'chapter'
    and ha.student_id = auth.uid()
    and not h.is_draft;

  if not found then
    raise exception 'Chapter item does not belong to this student homework.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.get_student_exercise_hint(
  p_homework_id uuid,
  p_item_id uuid
) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  v_hint text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.homework_items hi
    join public.homework_assignees ha on ha.homework_id = hi.homework_id
    join public.homeworks h on h.id = hi.homework_id
    where hi.homework_id = p_homework_id
      and hi.id = p_item_id
      and hi.item_type = 'exercise'
      and ha.student_id = auth.uid()
      and not h.is_draft
  ) then
    raise exception 'Exercise item does not belong to this student homework.' using errcode = '42501';
  end if;

  select es.hint into v_hint
  from public.homework_items hi
  join public.exercise_solutions es on es.exercise_id = hi.exercise_id
  join public.exercise_attempts ea
    on ea.homework_id = hi.homework_id
    and ea.item_id = hi.id
    and ea.student_id = auth.uid()
  where hi.homework_id = p_homework_id
    and hi.id = p_item_id
    and ea.hints_used > 0;
  return v_hint;
end;
$$;

create or replace function public.preserve_homework_visible_time()
returns trigger
language plpgsql
set search_path = public as $$
begin
  new.time_spent_seconds := greatest(old.time_spent_seconds, new.time_spent_seconds);
  new.started_at := now();
  return new;
end;
$$;

create trigger exercise_attempts_preserve_visible_time
before update on public.exercise_attempts
for each row execute function public.preserve_homework_visible_time();

create or replace function public.record_homework_visible_time(
  p_homework_id uuid,
  p_item_id uuid,
  p_seconds integer
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_attempt public.exercise_attempts%rowtype;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student'
  ) then
    raise exception 'A signed-in student is required.' using errcode = '42501';
  end if;
  if p_seconds is null or p_seconds < 0 or p_seconds > 60 then
    raise exception 'Visible time must be between zero and sixty seconds.' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.homework_items hi
    join public.homework_assignees ha on ha.homework_id = hi.homework_id
    join public.homeworks h on h.id = hi.homework_id
    where hi.homework_id = p_homework_id
      and hi.id = p_item_id
      and hi.item_type = 'exercise'
      and ha.student_id = auth.uid()
      and not h.is_draft
  ) then
    raise exception 'Exercise item does not belong to this student homework.' using errcode = '42501';
  end if;

  insert into public.exercise_attempts (homework_id, item_id, student_id)
  values (p_homework_id, p_item_id, auth.uid())
  on conflict (homework_id, item_id, student_id) do nothing;

  select * into v_attempt
  from public.exercise_attempts ea
  where ea.homework_id = p_homework_id
    and ea.item_id = p_item_id
    and ea.student_id = auth.uid()
  for update;

  if v_attempt.status <> 'in_progress' then
    return jsonb_build_object('time_spent_seconds', v_attempt.time_spent_seconds);
  end if;

  update public.exercise_attempts
  set time_spent_seconds = time_spent_seconds + p_seconds,
      updated_at = now()
  where id = v_attempt.id
  returning * into v_attempt;

  return jsonb_build_object('time_spent_seconds', v_attempt.time_spent_seconds);
end;
$$;

revoke all on function public.get_homework_chapter_for_student(uuid, uuid) from public, anon;
revoke all on function public.get_student_exercise_hint(uuid, uuid) from public, anon;
revoke all on function public.preserve_homework_visible_time() from public, anon, authenticated;
revoke all on function public.record_homework_visible_time(uuid, uuid, integer) from public, anon;
grant execute on function public.get_homework_chapter_for_student(uuid, uuid) to authenticated;
grant execute on function public.get_student_exercise_hint(uuid, uuid) to authenticated;
grant execute on function public.record_homework_visible_time(uuid, uuid, integer) to authenticated;