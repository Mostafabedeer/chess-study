# Prompt 14: board screens fit the viewport

Can be run now, before the redesign. It changes layout sizing only, not the look.

```
Read AGENTS.md first (especially the "Design changes" rule), then docs/design/responsive.md and
docs/design/changes.md.

IMPORTANT: do not restyle anything. Keep every color, font, text, button and the behavior of the board:
the arrow and circle drawing, the move annotation badges and colored moves, the Lichess blue squares,
the merida pieces, the coordinates, the engine panel and every route. Only change how the screens are
sized.

Goal: on every screen that shows a board, the board fills the full viewport height and the page never
scrolls vertically on desktop. Screens: the study editor (/studies/[id]/edit), session mode
(/session/[studyId]), the game session (/session/game/[gameId]), game detail (/games/[id]), the student
viewer (/my-studies/[id]) and /dev/board.

Do, following docs/design/responsive.md section 1 and 2:
1. For those routes, make the page shell exactly one viewport tall (100dvh) with overflow hidden on the
   page itself, a grid with rows for the header, the toolbar and the content, and min-height: 0 on every
   child that must shrink.
2. Size the board as the largest square that fits the free space: a container with container-type: size
   and the board at width: min(100cqw, 100cqh) with aspect-ratio 1. The evaluation bar (when the engine is
   on) has exactly the board's height and sits beside it. Remove any fixed pixel or fixed max sizes of the
   board.
3. Side panels (moves, comments, engine, game details, chapter list) scroll inside their own column
   (overflow-y: auto); they must never make the page taller. Keep their width as clamp(360px, 30vw, 480px).
4. Make chessground follow container size changes: call redrawAll() (or the library's resize method) from a
   ResizeObserver on the board container. Check that arrows, circles, badges, coordinates and the
   last-move highlight stay aligned while resizing.
5. Breakpoints: from 1024px the full layout; from 900px to 1023px board and panel side by side without a
   page scroll; under 900px one column with the board square, full width and sticky at the top, 48px Prev
   and Next buttons under it, and the page may scroll. Use dvh units, never vh.
6. The chapter list on the left (student viewer, session mode) becomes a chapter select above the board
   under 1280px.

Rules
- No new packages. No database changes. Do not change any component's props or any route.

When done
- List the files you changed.
- Test at 1920x1080, 1440x900, 1366x768, 1280x720, 1024x768, 768x1024, 390x844 and 360x640 and at 125% and
  150% browser zoom, and give me a short table: screen by size, with "no page scroll" and "board size" for
  each. Say which combinations still scroll and why.
```
