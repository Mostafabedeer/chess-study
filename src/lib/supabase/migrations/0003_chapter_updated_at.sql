alter table public.chapters
  add column updated_at timestamptz not null default now();

create or replace function public.set_chapter_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = greatest(
    clock_timestamp(),
    old.updated_at + interval '1 microsecond'
  );
  return new;
end;
$$;

create trigger chapters_set_updated_at
before update on public.chapters
for each row
execute function public.set_chapter_updated_at();

create or replace function public.touch_study_updated_at_from_chapter()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  changed_study_id uuid;
begin
  if tg_op = 'DELETE' then
    changed_study_id = old.study_id;
  else
    changed_study_id = new.study_id;
  end if;

  if tg_op = 'UPDATE' and old.study_id is distinct from new.study_id then
    update public.studies
    set updated_at = greatest(
      clock_timestamp(),
      updated_at + interval '1 microsecond'
    )
    where id = old.study_id;
  end if;

  update public.studies
  set updated_at = greatest(
    clock_timestamp(),
    updated_at + interval '1 microsecond'
  )
  where id = changed_study_id;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger chapters_touch_study_updated_at
after insert or update or delete on public.chapters
for each row
execute function public.touch_study_updated_at_from_chapter();
