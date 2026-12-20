# Prompt 13: draw arrows and circles on any board, like Lichess

Run this after prompts 11 and 12 (or before 12 if you prefer; they do not depend on each other).

```
Read AGENTS.md first (especially the "Design changes" rule), then docs/design/changes.md,
docs/design/tokens.md, docs/product/decisions.md and docs/screens/coach-studies.md.

IMPORTANT: I changed some layouts on purpose. Keep every existing layout. Only add or fix what this
prompt asks for.

Today drawing arrows and circles only works on some boards. I want it to work on EVERY board, the same
way as on Lichess: the study editor, session mode, the game detail page and the student viewer.

1. One shared drawing behavior
   - Find why drawing works on some boards and not others (for example drawable disabled, viewOnly, or
     different options). Put the drawing logic in ONE place, the shared board component, with a prop such
     as drawing = "save" | "temporary" | "off", and use it on all boards. Do not copy code per page.
   - Use chessground's drawable feature. Suppress the browser context menu on the board so right-click
     can be used for drawing. Right-button actions never move a piece.

2. How you draw (same as Lichess)
   - Right-click and drag from one square to another draws an ARROW. Right-click on a single square
     draws a CIRCLE. Shift+click and shift+drag do the same, for people without a right button.
   - Drawing the same arrow or circle again removes it. In the standalone study editor, a normal left-click
     removes all saved arrows and highlights for the current position from the PGN. During a synchronized
     live session, a normal left-click hides the coach's annotations for the current position and syncs
     that visibility to the student without deleting saved PGN shapes. Temporary shapes are cleared on a
     left-click or move.
   - Colors, by the keys held while drawing: no key = green; Ctrl or Shift = red; Alt, Command or Meta =
     blue; one key from each group = yellow. Use the Lichess brush colors (green #15781B, red #882020,
     blue #003088, yellow #e68f00) with the same transparency as Lichess, so arrows and circles look like
     the screenshot I sent (semi-transparent arrows with a clear head, circles as rings).
   - Only these four colors can be drawn.
   - Shapes follow the board orientation when the board is flipped, and scale with the board size.
   - Keep the touch fallback from the editor (the Arrow and Highlight tool buttons and the color row);
     they must use the same shape and color model.
   - Add a small "Drawing tips" text in the existing keyboard shortcuts popover: "Right-click or Shift+click
     to draw circles and arrows. Ctrl or Shift = red. Alt, Command or Meta = blue. One key from each =
     yellow. Draw the same shape again to remove it."

3. What happens to the drawings, per board
   - Study editor (drawing = "save"): shapes belong to the CURRENT move's node, and are saved to the PGN
     as [%cal ...] for arrows and [%csl ...] for circles, with the color letters G, R, B, Y (for example
     [%cal Gg1f3,Re2e4] and [%csl Gd4,Yc3]). Navigating to another move shows that move's own shapes.
     Drawing counts as an edit: autosave, undo and redo work for it, and the dirty-state warning applies.
   - Session mode and game detail (drawing = "temporary"): shapes are NOT saved; they disappear when the
     position changes (any move or navigation). Saved shapes of the move (from the study) still show under
     them.
   - Student viewer (drawing = "temporary"): students can draw temporary shapes for themselves; nothing
     is saved or shared, and the coach's saved shapes are always shown. (Mouse and pen only; no change for
     touch screens.)
   - Shapes are drawn above the pieces and below the move-quality badges.

4. Parsing and tests (src/lib/chess/pgn.ts, plain TypeScript)
   - Make sure [%cal] and [%csl] are parsed and written back exactly, with all four color letters, and
     that they never appear in the comment text shown to users. If there is a test runner, add a round-trip
     test with [%cal Ge2e4,Rg1f3,Bd1h5,Ya1a8] and [%csl Gd4,Re5,Yc3,Bb2]. If not, tell me and do not install one.

5. Small extra from the Lichess screenshot (optional, tell me if you skip it)
   - Scrolling the mouse wheel over a board moves through the game (up = previous move, down = next move)
     on the editor, session mode, game detail and student viewer. It only reacts while the pointer is over
     the board, never changes the page scroll anywhere else, and can be turned off with a "Scroll to move"
     toggle (default on) in the display options popover, saved in localStorage.

Rules
- No new packages. No database changes. Keep the board component's other props and behavior.

When done
- List the files you created and changed, and why drawing did not work on every board before.
- Give me a checklist to test: right-click arrows and circles in the four colors on each board; Shift+click
  as an alternative; removing a shape by drawing it again; flipping the board with shapes on; the saved
  shapes after a reload in the editor and in the downloaded PGN (open it in Lichess or ChessBase and check
  the arrows); temporary shapes clearing on a move in session mode; a student drawing temporarily; and the
  right-click menu not appearing on the board.
```
