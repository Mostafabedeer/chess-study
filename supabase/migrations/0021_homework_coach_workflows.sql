alter table public.homeworks
  add column is_draft boolean not null default false,
  add column due_timezone text not null default 'UTC',
  add column last_reminded_at timestamptz;

alter table public.homework_assignees
  add column last_reminded_at timestamptz;

create table public.homework_draft_students (
  homework_id uuid not null references public.homeworks(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (homework_id, student_id)
);

alter table public.homework_draft_students enable row level security;
create policy homework_draft_students_coach_read on public.homework_draft_students
  for select to authenticated
  using (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_draft_students.homework_id
        and h.coach_id = auth.uid()
        and public.is_coach()
    )
  );
revoke all on public.homework_draft_students from anon, authenticated;
grant select on public.homework_draft_students to authenticated;

drop policy homeworks_assignee_read on public.homeworks;
create policy homeworks_assignee_read on public.homeworks for select to authenticated
  using (
    not is_draft
    and exists (
      select 1 from public.homework_assignees ha
      where ha.homework_id = homeworks.id and ha.student_id = auth.uid()
    )
  );

drop policy homework_items_assignee_read on public.homework_items;
create policy homework_items_assignee_read on public.homework_items for select to authenticated
  using (
    exists (
      select 1
      from public.homework_assignees ha
      join public.homeworks h on h.id = ha.homework_id
      where ha.homework_id = homework_items.homework_id
        and ha.student_id = auth.uid()
        and not h.is_draft
    )
  );

drop policy exercises_assigned_student_read on public.exercises;
create policy exercises_assigned_student_read on public.exercises for select to authenticated
  using (
    exists (
      select 1
      from public.homework_items hi
      join public.homework_assignees ha on ha.homework_id = hi.homework_id
      join public.homeworks h on h.id = hi.homework_id
      where hi.exercise_id = exercises.id
        and ha.student_id = auth.uid()
        and not h.is_draft
    )
  );

create or replace function public.is_homework_student(p_student_id uuid)
returns boolean
language sql stable security definer set search_path = public, auth, pg_temp as $$
  select public.is_coach() and exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    join public.invites i on lower(i.email) = lower(u.email)
    where p.id = p_student_id
      and p.role = 'student'
      and i.invited_by = auth.uid()
      and i.accepted_at is not null
  );
$$;

create or replace function public.list_coach_homework_students()
returns table (id uuid, full_name text)
language sql stable security definer set search_path = public, auth, pg_temp as $$
  select distinct p.id, p.full_name
  from public.profiles p
  join auth.users u on u.id = p.id
  join public.invites i on lower(i.email) = lower(u.email)
  where p.role = 'student'
    and i.invited_by = auth.uid()
    and i.accepted_at is not null
    and public.is_coach()
  order by p.full_name;
$$;

drop policy homework_assignees_coach_insert on public.homework_assignees;
create policy homework_assignees_coach_insert on public.homework_assignees for insert to authenticated
  with check (
    exists (
      select 1 from public.homeworks h
      where h.id = homework_assignees.homework_id and h.coach_id = auth.uid() and public.is_coach()
    )
    and public.is_homework_student(homework_assignees.student_id)
  );

drop policy homework_assignees_coach_update on public.homework_assignees;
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
    and public.is_homework_student(homework_assignees.student_id)
  );

create or replace function public.save_coach_homework(
  p_homework_id uuid,
  p_title text,
  p_instructions text,
  p_due_at timestamptz,
  p_due_timezone text,
  p_item_specs jsonb,
  p_student_ids uuid[],
  p_assign boolean,
  p_confirm_remove_attempted boolean default false
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_coach_id uuid := auth.uid();
  v_homework public.homeworks%rowtype;
  v_homework_id uuid;
  v_due_timezone text := coalesce(nullif(trim(p_due_timezone), ''), 'UTC');
  v_student_ids uuid[] := coalesce(p_student_ids, '{}'::uuid[]);
  v_spec jsonb;
  v_item_id uuid;
  v_item_type text;
  v_exercise_id uuid;
  v_chapter_id uuid;
  v_position integer := 0;
  v_attempted_removal_count integer := 0;
  v_distinct_student_count integer := 0;
  v_is_draft boolean;
begin
  if v_coach_id is null or not public.is_coach() then
    raise exception 'A signed-in coach is required.' using errcode = '42501';
  end if;
  if p_title is null or length(trim(p_title)) not between 1 and 160 then
    raise exception 'Title must be between 1 and 160 characters.' using errcode = '22023';
  end if;
  if length(coalesce(p_instructions, '')) > 4000 then
    raise exception 'Instructions must be 4000 characters or fewer.' using errcode = '22023';
  end if;
  if not exists (select 1 from pg_timezone_names where name = v_due_timezone) then
    raise exception 'Choose a valid time zone.' using errcode = '22023';
  end if;
  if p_item_specs is null
    or jsonb_typeof(p_item_specs) <> 'array'
    or jsonb_array_length(p_item_specs) > 100
  then
    raise exception 'Homework must contain no more than 100 valid items.' using errcode = '22023';
  end if;
  if p_assign and jsonb_array_length(p_item_specs) = 0 then
    raise exception 'Add at least one item before assigning homework.' using errcode = '22023';
  end if;
  if p_assign and p_due_at is null then
    raise exception 'Set a due date and time before assigning homework.' using errcode = '22023';
  end if;
  if p_assign and coalesce(cardinality(v_student_ids), 0) = 0 then
    raise exception 'Choose at least one student before assigning homework.' using errcode = '22023';
  end if;
  if p_homework_id is not null then
    select * into v_homework from public.homeworks h
    where h.id = p_homework_id and h.coach_id = v_coach_id
    for update;
    if not found then
      raise exception 'Homework not found or access denied.' using errcode = '42501';
    end if;
  end if;
  if coalesce(cardinality(v_student_ids), 0) > 500 then
    raise exception 'Choose no more than 500 students.' using errcode = '22023';
  end if;
  select count(distinct selected.student_id) into v_distinct_student_count
  from unnest(v_student_ids) as selected(student_id);
  if v_distinct_student_count <> coalesce(cardinality(v_student_ids), 0) then
    raise exception 'Student selection contains duplicates.' using errcode = '22023';
  end if;
  if exists (
    select 1
    from unnest(v_student_ids) as selected(student_id)
    left join public.profiles p on p.id = selected.student_id
    where p.id is null or p.role <> 'student' or not public.is_homework_student(p.id)
  ) then
    raise exception 'Every selected account must be this coach’s student.' using errcode = '42501';
  end if;

  for v_spec in select value from jsonb_array_elements(p_item_specs) as requested(value)
  loop
    if jsonb_typeof(v_spec) <> 'object' then
      raise exception 'Homework item is invalid.' using errcode = '22023';
    end if;
    if nullif(v_spec ->> 'id', '') is not null then
      if v_spec ->> 'id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception 'Homework item is invalid.' using errcode = '22023';
      end if;
      v_item_id := (v_spec ->> 'id')::uuid;
      if p_homework_id is null or not exists (
        select 1 from public.homework_items hi
        where hi.id = v_item_id and hi.homework_id = p_homework_id
      ) then
        raise exception 'An existing homework item is unavailable.' using errcode = '42501';
      end if;
    else
      v_item_type := v_spec ->> 'item_type';
      if v_item_type = 'exercise' then
        if coalesce(v_spec ->> 'exercise_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
          raise exception 'Choose a valid exercise.' using errcode = '22023';
        end if;
        v_exercise_id := (v_spec ->> 'exercise_id')::uuid;
        if not exists (
          select 1 from public.exercises e
          join public.exercise_solutions es on es.exercise_id = e.id
          where e.id = v_exercise_id and e.coach_id = v_coach_id
        ) then
          raise exception 'Every exercise must belong to this coach and have a solution.' using errcode = '42501';
        end if;
      elsif v_item_type = 'chapter' then
        if coalesce(v_spec ->> 'chapter_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
          raise exception 'Choose a valid chapter.' using errcode = '22023';
        end if;
        v_chapter_id := (v_spec ->> 'chapter_id')::uuid;
        if not exists (
          select 1 from public.chapters c
          join public.studies s on s.id = c.study_id
          where c.id = v_chapter_id and s.owner_id = v_coach_id
        ) then
          raise exception 'Every chapter must belong to this coach.' using errcode = '42501';
        end if;
      else
        raise exception 'Homework item type is invalid.' using errcode = '22023';
      end if;
    end if;
  end loop;

  if exists (
    select 1
    from (
      select coalesce(
        nullif(value ->> 'id', ''),
        concat_ws(':', value ->> 'item_type', value ->> 'exercise_id', value ->> 'chapter_id')
      ) as item_key
      from jsonb_array_elements(p_item_specs) as requested(value)
    ) requested_items
    group by item_key
    having count(*) > 1
  ) then
    raise exception 'Homework items cannot be duplicated.' using errcode = '22023';
  end if;

  if p_homework_id is not null then
    select count(*) into v_attempted_removal_count
    from public.homework_items hi
    where hi.homework_id = p_homework_id
      and not exists (
        select 1 from jsonb_array_elements(p_item_specs) as requested(value)
        where requested.value ->> 'id' = hi.id::text
      )
      and (
        exists (select 1 from public.exercise_attempts ea where ea.homework_id = hi.homework_id and ea.item_id = hi.id)
        or exists (select 1 from public.homework_chapter_progress hp where hp.homework_id = hi.homework_id and hp.item_id = hi.id)
      );

    if v_attempted_removal_count > 0 and not p_confirm_remove_attempted then
      return jsonb_build_object(
        'needs_confirmation', true,
        'attempted_removal_count', v_attempted_removal_count
      );
    end if;
    if public.is_demo() and exists (
      select 1 from public.homework_items hi
      where hi.homework_id = p_homework_id
        and not exists (
          select 1 from jsonb_array_elements(p_item_specs) as requested(value)
          where requested.value ->> 'id' = hi.id::text
        )
    ) then
      raise exception 'Homework items cannot be removed in demo mode.' using errcode = '42501';
    end if;
    if public.is_demo() and exists (
      select 1 from public.homework_assignees ha
      where ha.homework_id = p_homework_id and not (ha.student_id = any(v_student_ids))
    ) then
      raise exception 'Students cannot be removed in demo mode.' using errcode = '42501';
    end if;
    v_is_draft := case when p_assign then false else v_homework.is_draft end;
    v_homework_id := p_homework_id;

    update public.homeworks
    set title = trim(p_title),
        instructions = coalesce(p_instructions, ''),
        due_at = p_due_at,
        due_timezone = v_due_timezone,
        is_draft = v_is_draft,
        updated_at = now()
    where id = v_homework_id;
  else
    v_is_draft := not p_assign;
    insert into public.homeworks (
      coach_id, title, instructions, due_at, due_timezone, is_draft
    ) values (
      v_coach_id, trim(p_title), coalesce(p_instructions, ''), p_due_at, v_due_timezone, v_is_draft
    ) returning id into v_homework_id;
  end if;

  update public.homework_items
  set position = position + 1000000
  where homework_id = v_homework_id;

  delete from public.homework_items hi
  where hi.homework_id = v_homework_id
    and not exists (
      select 1 from jsonb_array_elements(p_item_specs) as requested(value)
      where requested.value ->> 'id' = hi.id::text
    );

  for v_spec in select value from jsonb_array_elements(p_item_specs) as requested(value)
  loop
    if nullif(v_spec ->> 'id', '') is not null then
      update public.homework_items
      set position = v_position
      where id = (v_spec ->> 'id')::uuid and homework_id = v_homework_id;
    else
      v_item_type := v_spec ->> 'item_type';
      if v_item_type = 'exercise' then
        insert into public.homework_items (homework_id, item_type, exercise_id, position)
        values (v_homework_id, 'exercise', (v_spec ->> 'exercise_id')::uuid, v_position);
      else
        insert into public.homework_items (homework_id, item_type, chapter_id, position)
        values (v_homework_id, 'chapter', (v_spec ->> 'chapter_id')::uuid, v_position);
      end if;
    end if;
    v_position := v_position + 1;
  end loop;

  if p_assign or not v_is_draft then
    delete from public.homework_assignees ha
    where ha.homework_id = v_homework_id
      and not (ha.student_id = any(v_student_ids))
      and ha.status = 'assigned'
      and not exists (
        select 1 from public.exercise_attempts ea
        where ea.homework_id = ha.homework_id and ea.student_id = ha.student_id
      )
      and not exists (
        select 1 from public.homework_chapter_progress hp
        where hp.homework_id = ha.homework_id and hp.student_id = ha.student_id
      );

    if p_assign or not v_is_draft then
      insert into public.homework_assignees (homework_id, student_id)
      select v_homework_id, selected.student_id
      from unnest(v_student_ids) as selected(student_id)
      on conflict (homework_id, student_id) do nothing;
    end if;
    delete from public.homework_draft_students where homework_id = v_homework_id;
  else
    delete from public.homework_draft_students where homework_id = v_homework_id;
    insert into public.homework_draft_students (homework_id, student_id)
    select v_homework_id, selected.student_id
    from unnest(v_student_ids) as selected(student_id);
  end if;

  return jsonb_build_object(
    'id', v_homework_id,
    'is_draft', v_is_draft,
    'assigned_students', case when v_is_draft then 0 else cardinality(v_student_ids) end
  );
end;
$$;

create or replace function public.record_homework_reminder(
  p_homework_id uuid,
  p_student_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_coach_id uuid := auth.uid();
  v_reminded_at timestamptz := now();
begin
  if v_coach_id is null or not public.is_coach() then
    raise exception 'A signed-in coach is required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.homeworks h
    where h.id = p_homework_id and h.coach_id = v_coach_id and not h.is_draft
  ) then
    raise exception 'Homework not found or access denied.' using errcode = '42501';
  end if;
  if p_student_id is null then
    update public.homework_assignees
    set last_reminded_at = v_reminded_at
    where homework_id = p_homework_id;
  else
    update public.homework_assignees
    set last_reminded_at = v_reminded_at
    where homework_id = p_homework_id and student_id = p_student_id;
    if not found then
      raise exception 'Student is not assigned this homework.' using errcode = '42501';
    end if;
  end if;
  update public.homeworks
  set last_reminded_at = v_reminded_at, updated_at = v_reminded_at
  where id = p_homework_id;
  return jsonb_build_object('reminded_at', v_reminded_at);
end;
$$;

create or replace function public.mark_homework_reviewed(
  p_homework_id uuid,
  p_student_id uuid,
  p_feedback text
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_coach_id uuid := auth.uid();
  v_reviewed_at timestamptz := now();
begin
  if v_coach_id is null or not public.is_coach() then
    raise exception 'A signed-in coach is required.' using errcode = '42501';
  end if;
  if length(coalesce(p_feedback, '')) > 4000 then
    raise exception 'Feedback must be 4000 characters or fewer.' using errcode = '22023';
  end if;
  update public.homework_assignees ha
  set coach_feedback = nullif(trim(coalesce(p_feedback, '')), ''),
      reviewed_at = v_reviewed_at,
      status = 'reviewed',
      updated_at = v_reviewed_at
  from public.homeworks h
  where h.id = p_homework_id
    and h.coach_id = v_coach_id
    and not h.is_draft
    and ha.homework_id = h.id
    and ha.student_id = p_student_id
    and ha.status in ('completed', 'reviewed');
  if not found then
    raise exception 'Completed homework submission not found.' using errcode = '42501';
  end if;
  return jsonb_build_object('reviewed_at', v_reviewed_at);
end;
$$;

revoke all on function public.save_coach_homework(uuid, text, text, timestamptz, text, jsonb, uuid[], boolean, boolean) from public, anon;
grant execute on function public.save_coach_homework(uuid, text, text, timestamptz, text, jsonb, uuid[], boolean, boolean) to authenticated;
revoke all on function public.is_homework_student(uuid) from public, anon;
grant execute on function public.is_homework_student(uuid) to authenticated;
revoke all on function public.list_coach_homework_students() from public, anon;
grant execute on function public.list_coach_homework_students() to authenticated;
revoke all on function public.record_homework_reminder(uuid, uuid) from public, anon;
grant execute on function public.record_homework_reminder(uuid, uuid) to authenticated;
revoke all on function public.mark_homework_reviewed(uuid, uuid, text) from public, anon;
grant execute on function public.mark_homework_reviewed(uuid, uuid, text) to authenticated;