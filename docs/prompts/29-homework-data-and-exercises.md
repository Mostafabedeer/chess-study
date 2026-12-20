# Prompt 29: homework, part 1 (database and exercises)

Run after the board work (prompts 25 to 27) or any time the app is stable. First replace `docs/product/homework.md`, `docs/screens/homework.md`, `docs/product/routes.md`, `docs/product/decisions.md`, `docs/design/images/README.md` and `docs/README.md` in your repo, and export the new PNGs from the canvas (names are in the images README).

```
Read AGENTS.md first, then docs/product/homework.md, docs/screens/homework.md, docs/design/tokens.md,
docs/design/responsive.md, docs/design/changes.md, docs/design/images/README.md and docs/product/routes.md.
Look at docs/design/images/exercises.png and exercise-editor.png.

IMPORTANT: do not change the look or behavior of anything that exists. Never touch the board's behavior, drawing
of arrows and circles, the move annotations, live sessions, the engine, comments or any existing route. You only
ADD the homework feature. Use the shared components in src/components/ui/ and the design tokens (docs/design/tokens.md).
The source is private: add no GPL, AGPL or LGPL dependency, and no new package without asking me.

1. Database: write a NEW migration (the next free number) for everything in "Data (tables) and access" of
   docs/product/homework.md: exercises, exercise_solutions, homeworks, homework_items, homework_assignees,
   exercise_attempts, homework_chapter_progress, with RLS exactly as described (students can never select
   exercise_solutions; nobody writes attempts or status directly) and the five security-definer functions
   (submit_exercise_move, request_exercise_hint, give_up_exercise, mark_chapter_reviewed, finish_homework).
   Each function must check that the caller is an assignee of that homework and that the item belongs to it,
   use `set search_path = public`, and never return the solution before the student solved or gave up. Include
   the "accept any checkmate" rule and the 3-wrong-tries rule for giving up. Also add demo restrictive policies
   like the existing ones (demo users cannot delete). Show me the migration and tell me anything you would
   change BEFORE I run it. Then use the regenerated types.
2. SQL tests (a documented script I can run in the Supabase SQL editor, or tests if the project has a runner)
   for: a student cannot read exercise_solutions; a student cannot call the functions for a homework not
   assigned to them; a wrong move increments the counter and does not reveal anything; a correct move returns
   the reply; solving returns the explanation; giving up before 3 tries is refused; another coach cannot see my
   exercises.
3. Exercise editor `/exercises/new` and `/exercises/[id]/edit` (coach only), as in exercise-editor.png:
   - Position: paste a FEN (validate with chess.js), set from a study position, flip board; side to move from the FEN.
   - Record the solution by playing moves on the board with the existing board component: the side to move's moves
     are the student's moves, the other side's moves are the automatic replies; add alternative lines ("+ Add
     another correct line"); show each line as a move list with delete; switch "Also accept any checkmate".
   - Fields: title, question (default "White to move. Find the best move." from the side to move), tags, difficulty
     1 to 5, hint, explanation. "Test it" opens the student runner preview for the coach (no attempt saved).
   - Save with a Server Action (coach only, owner from the session); validate lengths and that every line is
     legal from the start position (replay with chess.js) before saving.
4. Exercise library `/exercises` as in exercises.png: search, tag segments, a responsive grid of cards with a small
   board, title, tags, "used in N homework" and difficulty; New exercise and "From a study" buttons; edit and delete
   (delete is blocked when an exercise is in a homework, with a clear message). Empty, loading and error states.
5. Study editor entry point: in the editor's toolbar or move menu add "Make exercise from this position". It opens
   the exercise editor prefilled with the current position, and the following moves of the chapter (the main line)
   as the first solution line the coach can edit.
6. Navigation: add "Exercises" under the new Homework section (a sub-link or a tab on /homework; the Homework link
   itself arrives in prompt 30).

Rules: Server Components for reading, Server Actions for writing with the normal server client (RLS applies); never
trust ids from the client; solutions are never sent to student routes; match the PNGs; follow responsive.md.

When done
- List the files you created and changed, the migration (for my review) and the SQL test results.
- Give me a checklist: create an exercise from scratch and from a study position, add an alternative line, test it,
  edit, delete one that is unused and try deleting a used one, and verify with a student account that the solution
  tables cannot be read.
```
