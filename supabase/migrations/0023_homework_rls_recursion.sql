create or replace function public.is_homework_owner(p_homework_id uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and public.is_coach() and exists (
    select 1
    from public.homeworks h
    where h.id = p_homework_id and h.coach_id = auth.uid()
  );
$$;

create or replace function public.is_homework_assigned(p_homework_id uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and exists (
    select 1
    from public.homework_assignees ha
    where ha.homework_id = p_homework_id and ha.student_id = auth.uid()
  );
$$;

revoke all on function public.is_homework_owner(uuid) from public, anon;
revoke all on function public.is_homework_assigned(uuid) from public, anon;
grant execute on function public.is_homework_owner(uuid) to authenticated;
grant execute on function public.is_homework_assigned(uuid) to authenticated;

drop policy homeworks_assignee_read on public.homeworks;
create policy homeworks_assignee_read on public.homeworks for select to authenticated
  using (not is_draft and public.is_homework_assigned(id));

drop policy homework_assignees_coach_read on public.homework_assignees;
create policy homework_assignees_coach_read on public.homework_assignees for select to authenticated
  using (public.is_homework_owner(homework_id));