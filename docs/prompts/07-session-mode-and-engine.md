# Prompt 7: session mode and the engine

Run this only after prompt 6 works (comments, replies and the dashboard work, and the privacy test passed).

```
Read AGENTS.md first, then docs/product/decisions.md, docs/design/tokens.md,
docs/screens/coach-session.md, docs/screens/coach-studies.md (study editor section),
docs/design/images/README.md, and supabase/migrations/.
Look at these PNGs in docs/design/images/: session-mode.png, session-mode-engine-on.png, study-editor.png.

Do build step 6 from docs/product/roadmap.md: the Stockfish engine panel (coach only) and session
mode. Do NOT build the games database yet.

1. Database: write supabase/migrations/0005_session_notes.sql (do not edit earlier migrations)
   - Table session_notes: id, coach_id (references profiles), study_id (references studies, cascade),
     student_id (references profiles, nullable), body text (max 10000 characters), updated_at. One row
     per (coach_id, study_id, student_id); add a unique index that treats a null student_id as one
     value. Enable RLS: only the coach who owns the row can select, insert, update and delete it.
   - Tell me to run it and to regenerate src/types/database.types.ts.

2. Engine (coach only)
   - Use the `stockfish` package, in the single-threaded WebAssembly build that does not need
     cross-origin isolation (check the package README for the exact files). Copy the engine files to
     public/engine/ with a small script (and run it from a postinstall script), and load the engine in a
     Web Worker through a typed wrapper in src/lib/chess/engine.ts: start, setPosition(fen), analyse
     with MultiPV (1 to 3 lines), stop and destroy. Parse the UCI output into lines with score
     (centipawns or mate), depth and the principal variation, and convert the moves to SAN with
     chess.js. Scores are shown from White's point of view (+0.4, -1.2, M3).
   - src/components/board/EnginePanel.tsx (client): an On/Off switch (off by default), a selector for
     1 to 3 lines, a depth limit (default 20), and the lines as in session-mode-engine-on.png.
     Re-analyse when the position changes (debounce about 150 ms, stop the previous search). Stop and
     destroy the engine when the switch goes off or the component unmounts. Show "Engine unavailable"
     with the reason if the worker fails to start.
   - Load the engine code only with a dynamic import inside coach-only client components. Student routes
     must never load the engine files or code. Replace the static "Hidden from students" row in the
     study editor with this panel (still labelled "Hidden from students").

3. Session mode: /session/[studyId]?student=<id>&chapter=<id> (coach only; check the role on the
   server and 404 for others)
   - Layout as in session-mode.png: a distraction-free page without the normal navigation. Top bar:
     "Session with {student name}" (or "Session" when no student) and the study name, and an "Exit
     session" button that returns to the study editor. Large board (640px on desktop, fluid below), the
     move list, the EnginePanel (off by default), and a "Private notes" textarea that autosaves to
     session_notes with a debounce and the same "Saving... / Saved" status as the editor.
   - A chapter switcher (previous and next chapter) and a flip-board button.
   - Free analysis: the coach can play moves on the board that are NOT saved to the chapter (they appear
     as a temporary line). A "Reset to chapter" button returns to the saved position, and an
     "Add this line to the chapter" button saves the temporary line as a variation (reuse the editor logic
     from prompt 4).
   - Keyboard: Left/Right/Up/Down/Home/End as in the editor, E toggles the engine, F flips the board.

4. Entry points
   - Enable the "Session mode" button in the study editor: a small dialog lets the coach pick a student
     (from the students this study is shared with) or "No student", then opens the session.
   - Enable the "Start a session" button on the dashboard (continues the most recent study).
   - On the Students page add a "Start session" button in a student's panel that lets the coach pick one
     of that student's assigned studies.

Rules
- Server Components for reading and Server Actions for writing, with the normal server Supabase client
  (RLS applies). Never use the admin client here.
- Keep the engine wrapper and the line parsing in plain TypeScript without React, so they can be
  tested. Add unit tests for the UCI parsing if the project already has a test runner; if not, tell me and
  do not install one.
- Real buttons and labels, visible focus, no new colors beyond docs/design/tokens.md. Match the PNGs.

When done
- List the files you created and changed, and remind me to run migration 0005 and regenerate types.
- Give me a checklist to test: start a session with and without a student, the engine on and off and
  the number of lines, moving through a chapter, a temporary line then Reset and Add to chapter, the
  notes autosave and reload, exiting a session, and as a student: the session URL must give a 404,
  and the browser Network tab on student pages must not load anything from /engine.
- Do not start the games database.
```
