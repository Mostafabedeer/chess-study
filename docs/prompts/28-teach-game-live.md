# Prompt 28: teach a game from the games database as a live session

Run after the live session works (prompts 21 to 24). First replace `docs/product/live-sessions.md`, `docs/screens/coach-games.md` and `docs/design/images/README.md` in your repo, add the migration `0013_lesson_studies.sql` (use the next free number), and export `teach-game-live.png` and the updated `game-detail.png` from the canvas.

```
Read AGENTS.md first, then docs/product/live-sessions.md (especially the rule about game sessions),
docs/screens/coach-games.md, docs/screens/live-session.md, docs/design/tokens.md, docs/design/changes.md and the
live code from prompts 21 to 24. Look at docs/design/images/teach-game-live.png and game-detail.png.

IMPORTANT: do not change the look of other screens, and never touch the board, drawing, annotations, the engine,
or the way live sessions sync. This feature only ADDS a way to start a live session from a game.

Problem: students cannot read the games table, so a game cannot be a live session by itself. Today the coach has
to add the game to a study first and then start the session.

Solution (do exactly this): "Teach live" puts the game into an automatic study for that student and starts the
normal live session on that chapter.

1. Database: use the migration that adds studies.kind ('study' or 'lessons'), studies.lesson_student_id,
   chapters.source_game_id and the two unique indexes. Review it, tell me what you would change, and use the
   regenerated types after I run it.
2. Server Action startLiveFromGame(gameId, studentId, keepInLessons) (coach only, normal server client, RLS
   applies, everything validated on the server):
   - Check that the game belongs to the coach and that studentId is a student profile (use the same validation as
     startLiveSession for who the coach may teach).
   - Find or create the "Live lessons" study for this coach and student: kind 'lessons', lesson_student_id set,
     title "Live lessons" (the student sees it as "Lessons"), no category, published. Create it on first use.
   - Make sure the student has an assignment to that study (create it if missing).
   - Find or create the chapter for this game: if a chapter with this source_game_id already exists in that study,
     reuse it; otherwise create one titled "White - Black" (and the date when present) with the game's PGN,
     start FEN and orientation, and source_game_id.
   - Call the existing startLiveSession for that study and chapter (it ends any other active session of this
     coach first) and return the session id and the URL of the coach's session page.
   - If keepInLessons is false, remember it on the live session (add it to live_sessions.state or a new column
     only if you must; tell me), and when the coach ends the session offer a small prompt "Remove this game from
     {student}'s Lessons?" with Remove and Keep; Remove deletes only that chapter (and the study stays).
3. Coach UI (see the PNGs):
   - On the game detail page and in each row of the games list, a primary button "Teach live" opens the dialog:
     the game, a list of students (mark the ones who are online if presence is available), the checkbox "Keep this
     game in the student's Lessons after the session" (on by default), Cancel and "Start live session".
   - On /session/game/[gameId] add the same "Teach live" button in the header.
   - Rename the old "Open in session" button to "Analyze privately". It keeps working exactly as before
     (a private board with the engine, nothing shared).
   - If the coach already has an active live session, the dialog says so and offers "Resume" or "End it and start
     this one".
   - In the coach's studies list, show studies with kind 'lessons' in a separate group "Live lessons" (one row per
     student) so they do not mix with normal studies; they can be opened like any study. Disable "Delete study" for
     them but allow deleting chapters. Studies with kind 'lessons' are not included in category filters.
4. Student UI: the student sees the lessons study in My studies with the label "Lessons" (a small pill instead of a
   category) and can open its chapters, comment on moves and use everything as in any study. Nothing else changes.
5. Security: only the coach can create these studies and chapters; a student can only read the lessons study that
   was assigned to them (RLS already covers it; verify with a test that another student cannot read it); the live
   session channel rules stay as they are. Demo mode: allowed for the demo coach and demo student; the nightly
   reset removes lessons studies of the demo coach.

Tests: unit tests for the server action (creates the study once, reuses it, reuses the chapter for the same game,
rejects a game that is not the coach's, rejects a non-student, handles an active session), if the project has a
runner.

When done
- List the files you created and changed.
- Give me a test checklist: open a game, Teach live with a student, see the live banner on the student side, the
  student sees the game and syncs; end the session and choose Keep; the student finds the game under Lessons and
  comments on a move; teach the same game to the same student again (no duplicate chapter); teach another game
  (same lessons study, new chapter); choose Remove after the session; "Analyze privately" still opens the private
  board; a second student cannot see these chapters.
```
