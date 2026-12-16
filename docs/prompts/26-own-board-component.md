# Prompt 26: replace chessground with react-chessboard (MIT)

Run after prompt 25 (the board must already be used only through the board wrapper in src/lib/board/). If you already have `26-own-board-component.md` in your repo, delete it: we are using react-chessboard instead.

```
Read AGENTS.md first, then docs/product/licenses.md, docs/design/changes.md, docs/design/tokens.md,
docs/design/responsive.md, docs/product/live-sessions.md and the board wrapper in src/lib/board/.

IMPORTANT: the app's source is PRIVATE and commercial. Replace the `chessground` package with `react-chessboard`
(MIT license) behind the existing board wrapper. Do NOT copy code, CSS or images from chessground or any other GPL
project. Everything must look and behave EXACTLY as it does today on every board screen (editor, session mode,
game session, game detail, student viewer, live student view). Never change a route or the data logic.

Step 1: install and study the library (before changing any screen).
- Install react-chessboard with an exact version (no ^). Check that it works with React 19 and Next.js 16
  (it needs "use client"). If it does not, stop and tell me.
- Read its types and docs in node_modules (the Options API: position, boardOrientation, allowDragging,
  onPieceDrop, onSquareClick, onSquareRightClick, squareStyles, squareRenderer, lightSquareStyle,
  darkSquareStyle, boardStyle, dropSquareStyle, showNotation and the notation styles, pieces (custom pieces),
  arrows, allowDrawingArrows, arrowOptions, animationDurationInMs, promotion handling).
- Give me a feature matrix BEFORE building: for each requirement in step 2, say "supported by the library",
  "supported with our own small code on top", or "not possible", with the option names you will use. If anything
  is "not possible", stop and ask me.
- Check the licenses of react-chessboard and every dependency it adds (npm run licenses:check), and check where
  its built-in piece artwork comes from. Do NOT use the built-in pieces; pass our own through the `pieces` option.

Step 2: requirements (all must work as before).
1. Board colors and shape: light squares #dee3e6, dark squares #8ca2ad through lightSquareStyle and
   darkSquareStyle; the top-left square light and bottom-right light in both orientations; the blue frame and
   14px radius through boardStyle; the board fills its square container (responsive) so my fit-to-viewport layout
   keeps working; no resize redraw code needed.
2. Pieces: our pieces module (merida files for now; prompt 27 replaces them) through the `pieces` option.
3. Coordinates: files along the bottom-left corner of each bottom square, ranks along the top-right corner of
   each right-hand square, in the opposite square color, reversed when flipped. Use the library's notation
   options if they can be positioned this way; otherwise turn its notation off and draw our own coordinate
   overlay.
4. Moving: click-click and drag and drop, legal destination dots (captures as rings), selection highlight,
   promotion picker, snap back on illegal drops, a read-only mode, last-move highlight rgba(155,199,0,.41), check
   highlight, and a short move animation. Legal moves still come from chess.js.
5. Arrows and circles: right-click drag draws an arrow and right-click on one square draws a circle (Shift+click
   as the alternative), colors by key (none green, Ctrl or Shift red, Alt/Command/Meta blue, one of each yellow)
   with the Lichess brush colors (#15781B, #882020, #003088, #e68f00) and today's transparency, drawing the same
   shape again removes it, shapes keep their owner (`by`) for live sessions, shapes clear on position change as
   today, the browser context menu is suppressed on the board, saved shapes still map to [%cal] and [%csl] in the
   PGN, and the touch tool buttons still work. Use the library's arrows and drawing where they satisfy this; add
   our own small overlay (an SVG layer inside our wrapper, our own code) for circles, key-modifier colors,
   ownership and anything else it cannot do.
6. Move annotation badge on the destination square (tokens colors), and the live session shapes, as overlays that
   never block clicks and scale with the board.
7. The wrapper's interface (props, callbacks, events) stays the same, so no screen changes except through the
   wrapper.

Step 3: switch every screen to the new implementation, remove the chessground package and every import of its CSS,
and delete the old board CSS that is no longer used.

Step 4: tests and parity.
- Tests for the logic we own: square and coordinate math in both orientations, the dark and light square rule,
  shape toggle and ownership, key-modifier to color mapping, arrow and circle conversion to and from PGN
  commands, and the promotion flow.
- For every board screen take screenshots before and after at 1440x900 and 390x844 and list any difference
  you cannot explain.

When done
- Report: the feature matrix, what needed our own overlay, the dependency license check output, lint and build.
- Give me a test checklist: moves by click and drag on mouse and touch, promotion, flip, window resize with a
  badge and shapes on, all arrow and circle colors, removing shapes, live session with student control in both
  directions, the engine panel and evaluation bar, move annotations, and keyboard use. Confirm that every board
  screen behaves exactly as before.
```
