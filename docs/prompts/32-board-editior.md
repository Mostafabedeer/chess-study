# Prompt 32: the board editor

Run after the board migration (prompts 25 to 27) and prompt 29 (exercises). First replace `docs/screens/board-editor.md`, `docs/product/routes.md`, `docs/product/homework.md`, `docs/product/decisions.md` and `docs/design/images/README.md` in your repo, and export `board-editor.png` and `board-editor-chapter.png` from the canvas.

```
Read AGENTS.md first, then docs/screens/board-editor.md, docs/product/homework.md, docs/design/tokens.md,
docs/design/responsive.md, docs/design/changes.md, docs/design/images/README.md and docs/product/routes.md. Look at
docs/design/images/board-editor.png and board-editor-chapter.png, and re-read the board wrapper in src/lib/board/.

IMPORTANT: do not change the look or behavior of anything that exists. Never touch the board's behavior in other
screens, drawing, annotations, live sessions or the engine. You only ADD the board editor. Use the shared
components and the design tokens. The source is private: no GPL, AGPL or LGPL dependency and no new package
without asking me.

1. Reusable position editor component (src/components/board-editor/PositionEditor.tsx and plain TypeScript logic in
   src/lib/chess/position.ts):
   - State: piece placement, side to move, castling rights, en passant square, orientation, with undo and redo.
   - Placement tools: select/move, a piece from a palette (click squares to place; clicking an occupied square with
     the same piece removes it), drag a piece from a palette onto the board, drag a piece on the board to another
     square, drag a piece off the board or use the delete tool or right-click to remove it. Two palette bars (the
     bar above the board is for the pieces of the color at the top, the bar below for the color at the bottom),
     each with select, king, queen, rook, bishop, knight, pawn and delete, as in the PNG. Flip board swaps them.
     Use the existing board wrapper in an "edit" mode where any move is allowed; if the library cannot place or
     remove pieces this way, add our own small overlay or palette handling in the wrapper (our own code).
   - Castling checkboxes are disabled and cleared unless the king and the rook are on their starting squares; the
     en passant select lists only valid squares; the side to move select.
   - Validation with chess.js and our own checks: exactly one king per side, no pawns on the first or last rank,
     kings not adjacent, the side that is not to move is not in check, castling rights consistent with the pieces,
     en passant square consistent with a pawn that could have just moved. Show "Legal position" or the list of
     problems; actions are disabled while invalid.
   - FEN output and input: a monospace field with Copy and "Paste FEN" (parse and validate, show a clear error).
   - "Set the board" presets: Starting position, Empty board, and a small list of common endgames and positions as
     FEN constants (Lucena, Philidor, king and pawn against king with opposition, rook against pawn, back rank
     mate, and so on) kept in one file so I can edit it.
   - Unit tests for the FEN builder and parser, castling and en passant rules, and every validation rule.
2. Route `/board-editor` (coach only) as in board-editor.png, with the query parameters `fen` (start position) and
   `returnTo` (a path in this app; validate that it starts with `/` and is not an external URL) so other screens
   can open it and get the FEN back. Layout follows docs/design/responsive.md (palettes and board fit the viewport
   height on desktop; under 900px the palettes sit above and below a full-width board).
3. Actions in "Use this position":
   - "Create an exercise from here": go to /exercises/new?fen=... (the exercise editor from prompt 29 reads `fen`).
   - "Add to a study as a chapter": the dialog from board-editor-chapter.png; a Server Action creates a chapter
     (or a new study) with start_fen and a PGN containing the SetUp and FEN headers, orientation, no moves, owned
     by the coach (validate everything on the server), then opens the chapter editor if asked.
   - "Analysis board (private)": a new coach-only route `/analysis?fen=...` that reuses the layout of the game
     session (/session/game/...): board, engine panel (off by default), free moves, flip, move list, Reset; nothing
     is saved or shared. Add "Add this line to a study as a chapter" there.
   - "Teach live from here": generalize the server action from prompt 28 (startLiveFromGame) so it can also start
     from a FEN: add the position as a chapter of the student's Lessons study and start the live session. If prompt
     28 is not done yet, hide this button and tell me.
4. Entry points: a secondary "Board editor" button on the studies page; in "Add chapter" a choice "From a position
   (board editor)"; in the exercise editor, "Set up the position" opens /board-editor with returnTo and the current
   FEN, and returning brings the FEN back.
5. States: loading, error and unsaved changes warning when leaving with edits. Demo mode: allowed.

When done
- List the files you created and changed.
- Give me a checklist: place and remove pieces by click, drag from palette, drag on the board, drag off, right-click
  and the trash tool; castling and en passant rules; every invalid position and its message; paste and copy a FEN;
  presets; undo and redo; flip with palettes; create an exercise from here; add as a chapter to a study and to a
  new study (the chapter editor opens at that position); the analysis board with the engine; teach live from
  here; a student account cannot open any of these routes; the phone layout.
```
