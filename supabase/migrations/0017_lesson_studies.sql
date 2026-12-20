-- Lesson studies: an automatic study per student that holds the games the coach teaches live.
-- NOTE: use the next free migration number if 0013 is taken.
alter table public.studies
  add column if not exists kind text not null default 'study' check (kind in ('study', 'lessons')),
  add column if not exists lesson_student_id uuid references public.profiles(id) on delete cascade;

-- At most one lessons study per coach and student.
create unique index if not exists studies_one_lessons_per_student
  on public.studies (owner_id, lesson_student_id) where kind = 'lessons';

alter table public.chapters
  add column if not exists source_game_id uuid references public.games(id) on delete set null;

-- A game becomes a chapter of a study at most once.
create unique index if not exists chapters_one_per_source_game
  on public.chapters (study_id, source_game_id) where source_game_id is not null;