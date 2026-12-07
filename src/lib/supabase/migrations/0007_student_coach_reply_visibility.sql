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
    and public.is_student_comment_thread(comments.id)
  )
);
