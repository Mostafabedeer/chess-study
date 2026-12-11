# Prompt 12: move annotation display, advantage bar and overall advantage

Run this after prompt 11 works.

```
Read AGENTS.md first (especially the "Design changes" rule), then docs/design/changes.md,
docs/design/tokens.md (board and move-quality colors), docs/product/decisions.md and
docs/screens/coach-studies.md.

IMPORTANT: I changed some layouts on purpose. Keep every existing layout. Only add what this prompt
asks for.

Today the editor shows annotations as text next to the move (e4!, e4?). The coach also has the engine
panel from prompt 7. I want it to look and work like Lichess's analysis board.

1. Move annotations on the board (editor, viewer, session mode and game detail)
   - When the current move has a move-quality annotation, show a round badge with the symbol (for
     example "??") on the top-right corner of the DESTINATION square of that move, like Lichess's "show
     move annotations" option. The badge scales with the board size, follows the board orientation
     (flipping the board moves it correctly), never blocks pieces or clicks (pointer-events none), and
     has a thin white border and a readable symbol.
   - Symbols and colors (docs/design/tokens.md): ?? #db3031 (white text), ? #f2b01e, ?! #56b4e9,
     !? #b48ae6, ! #81b64c, !! #26a69a. Text on them is dark (#14171c) except on red. Check that the
     contrast is 4.5:1 or more and adjust slightly if not.
   - NAG numbers: $1 !, $2 ?, $3 !!, $4 ??, $5 !?, $6 ?!. Only these six get a badge. Position symbols
     ($10 and up, such as =, +=, ±) have no badge and keep their current text display.
   - Badge placement for special moves: castling uses the king's destination square; a promotion uses the
     promotion square.
   - Add a "Show move annotations" toggle and a "Show coordinates" toggle (both default on) in a small
     display-options popover next to the board. Save the choices in localStorage. They apply to coach and
     students. Students see the badges
     too, because the annotations are part of the study.

2. Move list highlighting (like Lichess)
   - In the move list, a move that has one of the six quality annotations gets a background in the same
     color as its badge (with the text color rule above), so "e4?" has a yellow background and "e4??" a
     red one. Moves without an annotation keep the normal look.
   - The CURRENT move must stay clearly visible on top of that: keep the accent highlight for the current
     move as a 2px ring or outline, so an annotated move that is also current shows both its quality color
     and the ring. Do not use color alone: the symbol text stays visible.
   - Apply the same style in the editor, the student viewer, session mode and game detail, and keep
     the 44px touch targets on student screens.

3. Advantage bar and overall advantage (coach only: this comes from the engine, so students never see it)
   - An evaluation bar: a thin vertical bar on the left or right side of the board (follow the position the
     board layout already leaves free; do not move or resize the board). White's share fills from the
     bottom when White is at the bottom, and the bar flips when the board is flipped. A line marks the
     middle. Use the Lichess win-percentage curve to size it: whitePercent = 50 + 50 * (2 / (1 +
     exp(-0.00368208 * centipawns)) - 1), with a mate score drawn as full white or full black.
     Animate changes smoothly (respect prefers-reduced-motion). Put the number inside the bar at the
     side that is winning (for example +0.5).
   - The overall advantage: at the top of the engine panel, show a large evaluation number (+0.5, -1.3, M3)
     with the engine name, depth and a short label such as "White is slightly better" (use these bands:
     within 0.3 equal, up to 1.0 slightly better, up to 2.0 clearly better, more than 2.0 winning), like
     the +0.5 at the top of Lichess's engine panel.
   - Both come from the same engine analysis that EnginePanel already runs (the first line). Do not
     start a second engine. They appear only when the engine is ON, in the study editor, session mode and
     game detail, and are never rendered or loaded on student routes.
   - When the engine is off, the bar is hidden and the board keeps its normal size.

4. Data and code
   - Keep the symbol and NAG mapping in one plain TypeScript module (src/lib/chess/annotations.ts) with
     no React: NAG to symbol, symbol to color tokens, and the win-percentage and advantage-label helpers.
     Add unit tests if the project already has a test runner; if not, tell me and do not install one.
   - Colors come from the design tokens (Tailwind theme or CSS variables), not hard-coded in components.
   - No new packages without asking. No database changes.

When done
- List the files you created and changed.
- Give me a checklist to test: each of the six symbols shows the right badge and the right move-list
  color; a move that is both current and annotated; flipping the board; castling and promotion badges;
  the toggle and its saved state after reload; the evaluation bar with the engine on and off, with a mate
  score and when flipped; and as a student, the badges show but there is no bar, no engine panel and no
  engine files in the Network tab.
```
