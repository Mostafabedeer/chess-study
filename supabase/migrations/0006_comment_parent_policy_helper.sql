create or replace function public.comment_parent_in_chapter(
  p_parent uuid,
  p_chapter uuid
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.comments parent
    join public.chapters c on c.id = p_chapter
    join public.studies s on s.id = c.study_id
    where parent.id = p_parent
      and parent.chapter_id = p_chapter
      and (
        (public.is_coach() and s.owner_id = auth.uid())
        or (
          exists (
            select 1
            from public.profiles student
            where student.id = auth.uid()
              and student.role = 'student'
          )
          and public.is_assigned(s.id)
          and public.is_student_comment_thread(parent.id)
        )
      )
  );
$$;

revoke all on function public.comment_parent_in_chapter(uuid, uuid) from public, anon;
grant execute on function public.comment_parent_in_chapter(uuid, uuid) to authenticated;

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
    or public.comment_parent_in_chapter(comments.parent_id, comments.chapter_id)
  )
);
