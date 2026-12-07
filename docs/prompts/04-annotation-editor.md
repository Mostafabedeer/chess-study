# Prompt 4: the annotation editor

Run this only after prompt 3 works (studies, categories and chapters work, and PGN import works).

```
Read AGENTS.md first, then docs/product/decisions.md, docs/design/tokens.md,
docs/screens/coach-studies.md (study editor section), docs/design/images/README.md, and look at
docs/design/images/study-editor.png. Re-read src/lib/chess/pgn.ts and the board components.

Do the second half of build step 3 from docs/product/roadmap.md: turn the read-only viewer in the
study editor into an editor. Do NOT build sharing, students, comments from students, session mode or
the engine yet.

1. Database
   - Write supabase/migrations/0003_chapter_updated_at.sql: add chapters.updated_at (timestamptz,
     default now()) with a trigger that sets it on every update, and a trigger that also touches
     studies.updated_at when one of its chapters changes. Do not edit 0001 or 0002. Tell me to run it
     and to regenerate src/types/database.types.ts.

2. PGN serializer (src/lib/chess/pgn.ts, plain TypeScript, no React)
   - Add treeToPgn(tree, headers): write the tree back to PGN with move numbers, variations in
     parentheses, comments in braces, NAGs as symbols or $n, and the FEN and SetUp headers when the
     chapter starts from a FEN.
   - Support the standard annotation commands inside comments: [%cal Ge2e4,Rg1f3] for arrows and
     [%csl Gd4,Re5] for square highlights (G green, R red, Y yellow, B blue). Parse them into node
     data (arrows and highlights) and keep them out of the comment text shown to the user. Write them
     back when serializing, so the exported PGN works in ChessBase and Lichess.
   - Add unit tests if there is a test runner: parse then serialize then parse must give an equal
     tree for a PGN with variations, comments, NAGs and arrows. If there is no test runner, tell me and
     do not install one.

3. Editing the moves (study editor, desktop first)
   - Make the board playable for the coach with legal moves only (use chess.js for the legal
     destinations; handle promotion with a small piece picker). Click-click and drag both work.
   - Playing a move: if it equals the next move in the current line, just step forward. If the
     position already has a different next move, add it as a variation. At the end of a line, extend
     the line.
   - Move list actions for the selected move (a small menu or toolbar): Delete from here, Promote
     variation (make it the main line), and Make main line when inside a variation.
   - Undo and redo (Ctrl+Z, Ctrl+Shift+Z) for edits made in this session.
   - A "Flip board" button that changes the chapter orientation (white or black) and saves it.

4. Annotations (the right panel, like study-editor.png)
   - Tool row: Arrow, Highlight, Symbol. Drawing arrows and highlights works by right-click drag on the
     board (chessground's drawable), and the Arrow and Highlight buttons let you do it with the left
     button too on touch screens. Choose the color with a small row of four colors (green, red, yellow,
     blue). Arrows and highlights belong to the current move's node and are saved in the PGN.
   - Symbol: buttons for the move symbols !, ?, !!, ??, !?, ?! and the position symbols =, +=, =+, ±, ∓.
     Clicking toggles the symbol on the selected move.
   - Comment box for the selected move (textarea, max 5000 characters, grows with the text).
   - An Engine row that only says "Hidden from students" (no engine yet).

5. Saving
   - Autosave the chapter's PGN to the database with a debounce of about 1.5 seconds, using a Server
     Action. Show a status next to the chapter title: "Saving...", "Saved", or "Could not save. Retry".
   - Guard against overwriting a newer version: send the chapter's updated_at with the save; if it no
     longer matches, do not overwrite and tell the user "This chapter changed somewhere else. Reload to
     continue."
   - Warn before leaving the page (beforeunload) while there are unsaved changes.
   - "Download PGN" for the current chapter and for the whole study (all chapters in one .pgn file).

6. Viewer
   - The read-only PgnViewer must also show arrows and highlights stored in the node, so students will
     see them later. Use the same arrow color rules as the editor: green #4fb3a3-like for green, and
     keep the design token arrow color #e8a33d for the default.

Keyboard shortcuts (show them in a small "Keyboard" popover): Left/Right move, Up/Down switch
variations, Home/End first/last move, F flip, Ctrl+Z undo, Ctrl+Shift+Z redo.

Rules
- Server Actions with the normal server Supabase client (RLS applies), never the admin client. Validate
  inputs on the server and re-validate the PGN with the same parser before saving.
- Keep the editing logic in plain TypeScript (a reducer or small state module) with the React
  components thin, so it is testable.
- Real buttons with aria-labels, visible focus, 44px touch targets on student screens (the editor is
  desktop first, but keep it usable at tablet width). No new colors beyond docs/design/tokens.md.
- Do not break the read-only viewer that students will use.

When done
- List the files you created and changed, and remind me to run migration 0003 and regenerate types.
- Give me a checklist to test: play a new line, add a variation, promote it, delete from here, undo
  and redo, draw an arrow and a highlight, add a symbol and a comment, reload (everything must persist),
  download the PGN and open it in ChessBase or Lichess, edit the same chapter in two tabs.
- Do not start sharing or students.
```
