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

revoke all on function public.request_exercise_hint(uuid, uuid) from public, anon;
grant execute on function public.request_exercise_hint(uuid, uuid) to authenticated;