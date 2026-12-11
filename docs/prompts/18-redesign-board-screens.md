# Prompt 18: restyle the board screens and fit them to the viewport

Run after prompt 17. If you already ran prompt 14, keep its work and only verify it.

```
Read AGENTS.md first, then docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md,
docs/design/images/README.md, docs/product/routes.md, docs/screens/coach-studies.md, docs/screens/coach-session.md, docs/screens/coach-games.md, docs/screens/student.md.

IMPORTANT: this is a RESTYLE. Do not change behavior, data, routes or layouts that already exist.
Never touch these (see docs/design/changes.md): the board component and its behavior, the drawing of arrows
and circles (right-click or Shift+click, key-modifier colors, saved to the PGN), the move annotation badges
and colored moves in the move list and their meanings, the Lichess blue squares, the merida pieces, the
coordinates and the last-move highlight. Where the code differs from a PNG because I changed a layout on
purpose, the code wins; list such differences at the end and do not "fix" them.

Screens (PNGs): study-editor.png, study-editor-engine-on.png, session-mode.png, session-game.png,
game-detail.png, student-viewer-desktop.png, student-viewer-phone.png.
Routes: /studies/[id]/edit, /session/[studyId], /session/game/[gameId], /games/[id], /my-studies/[id].

Restyle everything AROUND the board only: the page chrome, toolbar, panels, cards, buttons, the engine card,
the comment and thread cards. The board, its overlays and the move-list logic stay as they are.

Details
- Breadcrumbs above the title: Studies / {study} / Chapter N (editor), Studies / {study} / Session, Games /
  {game} (game detail and game session), My studies / {study} / Chapter N (student viewer).
- Study editor: toolbar with the chapter title, the "Saved" status, the four move buttons grouped, Session mode,
  Flip board, Download PGN, Download study PGN and Keyboard; the right column has the Symbols button, the
  Engine card and the moves card. Engine on: the evaluation bar beside the board, the large evaluation number,
  "Stockfish · depth N", the label and the lines. Engine off: the same card with the switch off.
- Moves card: inline monospace moves with the quality-colored chips and the current-move ring, as in the PNGs.
- Student viewer: left sidebar with the ChapterList (sidebar variant: study name, "N chapters · N% viewed",
  progress bar, chapters), the board, and the right column with the moves card, the comment on the move, the
  student's thread (You and Coach reply), the follow-up box and the "Ask your coach" box. No engine.
- Session mode: header with breadcrumbs, title and Exit session; left card with the chapter list and Previous
  and Next chapter buttons; right column with Symbols, Flip board, Engine and moves. Game session: Game
  details card on the left, player bars above and below the board.
- Fit to the viewport (docs/design/responsive.md, sections 1 and 2): on desktop the page is exactly 100dvh with
  no vertical page scroll, the board is the largest square that fits, only the side panels scroll, and
  chessground gets a ResizeObserver redraw. Under 1280px the chapter list becomes a chapter select; under 900px
  the board is full width and sticky with 48px Prev and Next buttons under it.

Rules
- No new packages without asking me. No database changes. Use the shared components in src/components/ui/
  instead of one-off styles. Colors, fonts and sizes come only from docs/design/tokens.md (as theme tokens,
  never hard-coded hex values in components).
- Real <button>, <a>, <label> and <input>; visible focus; text contrast of 4.5:1 or more; touch targets of 44px
  or more on phone layouts.

When done
- List the files you changed.
- Test at 1920x1080, 1440x900, 1366x768, 1280x720, 1024x768, 768x1024, 390x844 and 360x640 and at 125% and
  150% zoom. Give me a table of screen by size: "no page scroll" yes or no, and the board size. Say which
  combinations still scroll and why.
- Confirm that arrows, circles, badges and annotation colors still work and still align after resizing.
```
