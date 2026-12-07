create extension if not exists pg_trgm;

alter table public.games
  add column fingerprint text,
  add column year int;

update public.games
set year = extract(year from date)::int
where date is not null;

create unique index games_owner_fingerprint_idx
  on public.games (owner_id, fingerprint);

create index games_white_trgm_idx
  on public.games using gin (lower(white) gin_trgm_ops);

create index games_black_trgm_idx
  on public.games using gin (lower(black) gin_trgm_ops);

create index games_event_trgm_idx
  on public.games using gin (lower(event) gin_trgm_ops);

create index games_opening_trgm_idx
  on public.games using gin (lower(opening) gin_trgm_ops);

create index games_owner_year_idx
  on public.games (owner_id, year);

create index games_owner_result_idx
  on public.games (owner_id, result);
