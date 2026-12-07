alter table public.comments
  add column san text,
  add column fen text,
  add constraint comments_body_length_check
    check (char_length(body) between 1 and 2000);

create index comments_chapter_parent_idx
  on public.comments (chapter_id, parent_id);

create or replace function public.is_student_comment_thread(p_comment uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles student
    join public.comments target on target.id = p_comment
    where student.id = auth.uid()
      and student.role = 'student'
      and (
        target.author_id = auth.uid()
        or (
          exists (
            select 1
            from public.profiles comment_author
            where comment_author.id = target.author_id
              and comment_author.role = 'coach'
          )
          and exists (
            select 1
            from public.comments root
            where root.id = target.parent_id
              and root.author_id = auth.uid()
              and root.chapter_id = target.chapter_id
          )
        )
      )
  );
$$;

revoke all on function public.is_student_comment_thread(uuid) from public, anon;
grant execute on function public.is_student_comment_thread(uuid) to authenticated;

create or replace function public.enforce_student_comment_rate_limit()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  recent_comment_count integer;
begin
  if not public.is_coach() then
    if auth.uid() is null or new.author_id <> auth.uid() then
      raise exception 'Comments must be written by the signed-in user.'
        using errcode = '42501';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
    select count(*)
      into recent_comment_count
      from public.comments
      where author_id = auth.uid()
        and created_at >= now() - interval '1 hour';

    if recent_comment_count >= 20 then
      raise exception 'You have reached the 20-comment hourly limit.'
        using errcode = 'P0001';
    end if;

    new.created_at := now();
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_student_comment_rate_limit() from public, anon;

create trigger comments_student_rate_limit
  before insert on public.comments
  for each row execute function public.enforce_student_comment_rate_limit();

drop policy comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated
using (
  (
    public.is_coach()
    and exists (
      select 1
      from public.chapters c
      join public.studies s on s.id = c.study_id
      where c.id = comments.chapter_id
        and s.owner_id = auth.uid()
    )
  )
  or (
    exists (
      select 1
      from public.profiles student
      where student.id = auth.uid()
        and student.role = 'student'
    )
    and (
      comments.author_id = auth.uid()
      or (
        comments.parent_id is not null
        and exists (
          select 1
          from public.profiles comment_author
          where comment_author.id = comments.author_id
            and comment_author.role = 'coach'
        )
        and public.is_student_comment_thread(comments.parent_id)
      )
    )
  )
);

drop policy comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  comments.author_id = auth.uid()
  and (
    (
      public.is_coach()
      and exists (
        select 1
        from public.chapters c
        join public.studies s on s.id = c.study_id
        where c.id = comments.chapter_id
          and s.owner_id = auth.uid()
      )
    )
    or (
      exists (
        select 1
        from public.profiles student
        where student.id = auth.uid()
          and student.role = 'student'
      )
      and exists (
        select 1
        from public.chapters c
        join public.studies s on s.id = c.study_id
        where c.id = comments.chapter_id
          and public.is_assigned(s.id)
      )
      and (
        comments.parent_id is null
        or public.is_student_comment_thread(comments.parent_id)
      )
    )
  )
  and (
    comments.parent_id is null
    or exists (
      select 1
      from public.comments parent
      where parent.id = comments.parent_id
        and parent.chapter_id = comments.chapter_id
    )
  )
);
