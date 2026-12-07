create unique index invites_one_pending_per_email
  on public.invites (invited_by, lower(email))
  where accepted_at is null;

create or replace function public.invite_email_has_account(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_coach() and exists (
    select 1
    from auth.users
    where lower(email) = lower(trim(p_email))
  );
$$;

revoke all on function public.invite_email_has_account(text) from public, anon;
grant execute on function public.invite_email_has_account(text) to authenticated;

create or replace function public.set_study_assignments(
  p_study uuid,
  p_student_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  selected_ids uuid[] := coalesce(p_student_ids, '{}'::uuid[]);
begin
  if auth.uid() is null
    or not public.is_coach()
    or not exists (
      select 1
      from public.studies
      where id = p_study and owner_id = auth.uid()
    )
  then
    raise exception 'Study not found or access denied.';
  end if;

  if exists (
    select 1
    from unnest(selected_ids) as requested(student_id)
    left join public.profiles p on p.id = requested.student_id
    where p.id is null or p.role <> 'student'
  ) then
    raise exception 'Every selected account must be a student.';
  end if;

  if public.is_demo() and exists (
    select 1
    from public.assignments a
    where a.study_id = p_study
      and not (a.student_id = any(selected_ids))
  ) then
    raise exception 'Assignments cannot be removed in demo mode.';
  end if;

  delete from public.assignments a
  where a.study_id = p_study
    and not (a.student_id = any(selected_ids));

  insert into public.assignments (study_id, student_id)
  select p_study, requested.student_id
  from (
    select distinct student_id
    from unnest(selected_ids) as input(student_id)
  ) as requested
  on conflict (study_id, student_id) do nothing;
end;
$$;

revoke all on function public.set_study_assignments(uuid, uuid[]) from public, anon;
grant execute on function public.set_study_assignments(uuid, uuid[]) to authenticated;
