-- DEMO PROJECT ONLY. Never run this on the private (real students) project.
--
-- Before running:
--  1. In the demo Supabase project, create two users (Authentication > Users > Add user):
--       demo-coach@example.com   and   demo-student@example.com
--     (use strong random passwords; put them in the demo deployment's server env vars)
--  2. Run all application migrations on the demo project before running this reset script.
--  3. Run this file. It creates public.reset_demo_data() and runs it once.
--
-- Reset every night: enable pg_cron in Supabase, then run:
--   select cron.schedule('reset-demo', '0 3 * * *', $$select public.reset_demo_data()$$);

create or replace function public.reset_demo_data() returns void
language plpgsql security definer set search_path = public as $$
declare
  coach uuid; student uuid;
  cat_open uuid; cat_tac uuid; cat_end uuid;
  s1 uuid; s2 uuid; s3 uuid; c1 uuid; c2 uuid; parent uuid;
begin
  select id into coach   from auth.users where email = 'demo-coach@example.com';
  select id into student from auth.users where email = 'demo-student@example.com';
  if coach is null or student is null then
    raise exception 'Create the demo users first (demo-coach@example.com and demo-student@example.com)';
  end if;

  update public.profiles set role = 'coach',   is_demo = true, full_name = 'Demo Coach'   where id = coach;
  update public.profiles set role = 'student', is_demo = true, full_name = 'Demo Student' where id = student;

  -- wipe the demo coach's content (chapters, assignments and comments cascade)
  delete from public.homeworks where coach_id = coach;
  delete from public.exercises where coach_id = coach;
  delete from public.studies where owner_id = coach;
  delete from public.games   where owner_id = coach;
  delete from public.invites where invited_by = coach;

  insert into public.invites (email, full_name, invited_by, accepted_at, expires_at)
  select u.email, 'Demo Student', coach, now(), now() + interval '100 years'
  from auth.users u
  where u.id = student;

  select id into cat_open from public.categories where name = 'Opening';
  select id into cat_tac  from public.categories where name = 'Tactics';
  select id into cat_end  from public.categories where name = 'Endgame';

  insert into public.studies (owner_id, category_id, title, description, is_published)
    values (coach, cat_open, 'Sicilian Najdorf Basics', 'Main ideas and the English Attack.', true) returning id into s1;
  insert into public.studies (owner_id, category_id, title, description, is_published)
    values (coach, cat_tac, 'Back Rank Mates', 'Spot the weak back rank.', true) returning id into s2;
  insert into public.studies (owner_id, category_id, title, description, is_published)
    values (coach, cat_end, 'Pawn Endgame Basics', 'Opposition and king activity.', true) returning id into s3;

  insert into public.chapters (study_id, title, position, pgn)
    values (s1, 'Main line 6.Be3', 1, '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 *') returning id into c1;
  insert into public.chapters (study_id, title, position, pgn)
    values (s1, 'English Attack ideas', 2, '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e6 7. f3 b5 *');
  insert into public.chapters (study_id, title, position, pgn, start_fen)
    values (s2, 'Rook to the back rank', 1,
      E'[SetUp "1"]\n[FEN "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"]\n\n1. Rd8# 1-0',
      '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
  insert into public.chapters (study_id, title, position, pgn, start_fen)
    values (s3, 'Opposition', 1,
      E'[SetUp "1"]\n[FEN "8/8/8/4k3/8/4K3/4P3/8 w - - 0 1"]\n\n1. Kd3 Kd5 2. e3 Ke5 3. e4 *',
      '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1');

  insert into public.assignments (study_id, student_id, last_viewed_at)
    values (s1, student, now() - interval '2 days'), (s2, student, null);

  insert into public.comments (chapter_id, author_id, ply, body)
    values (c1, student, 11, 'Why not play Bg5 here?') returning id into parent;
  insert into public.comments (chapter_id, author_id, parent_id, ply, body)
    values (c1, coach, parent, 11, 'Bg5 is also playable, but Be3 keeps more flexibility. We will look at it next session.');

  insert into public.games (owner_id, white, black, white_elo, black_elo, result, event, date, eco, opening, pgn)
  values
    (coach, 'Player A', 'Player B', 2450, 2410, '1-0', 'Open Championship', '2025-03-12', 'B90', 'Sicilian, Najdorf',
      '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 1-0'),
    (coach, 'Player C', 'Player D', 2380, 2395, '1/2-1/2', 'City Rapid', '2025-05-02', 'D37', 'Queen''s Gambit',
      '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Nf3 Be7 5. Bf4 O-O 1/2-1/2'),
    (coach, 'Player E', 'Player F', 2290, 2310, '0-1', 'Club Match', '2024-11-20', 'A30', 'English',
      '1. c4 c5 2. Nf3 Nf6 3. Nc3 e6 4. g3 b6 0-1');
  insert into public.games (owner_id, student_id, white, black, result, event, date, pgn)
    values (coach, student, 'Demo Student', 'Club Opponent', '1-0', 'Student Game', '2026-01-15',
      '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 1-0');
end;
$$;

-- Only the service role / cron may run it, never signed-in users.
revoke all on function public.reset_demo_data() from public, anon, authenticated;
grant execute on function public.reset_demo_data() to service_role;

select public.reset_demo_data();
