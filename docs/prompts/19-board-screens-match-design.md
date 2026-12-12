# Prompt 19: board screens match the new design, fit the viewport, and no flicker

Run after prompt 18 (which you already ran). This is a corrective pass: wherever the board screens built by prompt 18 differ from the PNGs, rebuild them to match. If you ran prompt 14, keep its work and only verify it.

```
Read AGENTS.md first, then docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md,
docs/design/images/README.md, docs/product/routes.md, docs/screens/coach-studies.md,
docs/screens/coach-session.md, docs/screens/coach-games.md and docs/screens/student.md.
Look at these PNGs in docs/design/images/: study-editor.png, study-editor-engine-on.png, session-mode.png,
session-game.png, game-detail.png, student-viewer-desktop.png, student-viewer-phone.png.

Screens: /studies/[id]/edit, /session/[studyId], /session/game/[gameId], /games/[id], /my-studies/[id].

First compare what prompt 18 built with the PNGs, screen by screen, and list every difference (layout,
order of controls, sizes, spacing, cards, the evaluation bar). Then fix them all.

THE DESIGN WINS ON THESE SCREENS. For the board screens only, the layout in the PNGs replaces the layout I
had before: rebuild the page structure, toolbars, columns, cards and spacing to match the PNGs exactly (same
order, same sizes, same style). The "code wins" rule in AGENTS.md does NOT apply here. If a control exists in
the app but is not in the PNG, keep the feature and put it in the nearest matching place; list each one at
the end.
What must NOT change: the board component and its behavior, drawing arrows and circles (right-click or
Shift+click, key-modifier colors, saved to the PGN), the move annotation badges and colored moves and their
meanings, the Lichess blue squares, the merida pieces, the coordinates, the last-move highlight, the engine
logic, saving, comments and every route.

1. Match the design
   - Breadcrumbs above the title: Studies / {study} / Chapter N (editor), Studies / {study} / Session,
     Games / {game} (game detail and game session), My studies / {study} / Chapter N (student viewer).
   - Study editor: toolbar with the chapter title, the "Saved" status, the four move buttons grouped, Session
     mode, Flip board, Download PGN, Download study PGN and Keyboard; the right column has the Symbols
     button, the Engine card and the moves card. Engine on: the evaluation bar beside the board, the large
     evaluation number, "Stockfish · depth N", the label and the lines.
   - Moves card: inline monospace moves, quality-colored chips, the current-move ring (see tokens.md).
   - Student viewer: left sidebar with the ChapterList (study name, "N chapters · N% viewed", progress bar,
     chapters), the board, and the right column with the moves card, the comment on the move, the student's
     thread, the follow-up box and the "Ask your coach" box. No engine.
   - Session mode: header with breadcrumbs, title and Exit session; left card with the chapter list and
     Previous and Next chapter buttons; right column with Symbols, Flip board, Engine and moves. Game
     session: Game details card on the left, player bars above and below the board. Game detail: players,
     board, details, buttons (Add to study, Open in session, Download PGN, Delete game), engine and moves.

2. Progress and evaluation bars: new style and no flashing
   - Style: the evaluation (advantage) bar is a 26px wide rounded bar with a #232c44 track, the white fill
     from the bottom, a thin midline and the number in the middle, exactly as in study-editor-engine-on.png.
     The study progress bar (4px, card-3 track, accent fill) and the progress ring come from tokens.md.
   - The flicker: when the position or the evaluation changes, the bar disappears and reappears quickly. Find
     the cause (most likely the bar or the evaluation unmounts or resets to empty while a new analysis runs,
     or a key or conditional render changes on every update). Fix it so that:
     a) the bar stays mounted the whole time the engine is on, and keeps showing the LAST evaluation while the
        next analysis is running (never reset to empty or to zero between positions);
     b) its height changes with a CSS transition (about 300ms, ease-out, respect prefers-reduced-motion), and
        only the fill height and the number change, not the layout;
     c) updates from the engine are throttled: ignore results below a minimum depth for display (for example
        depth 8), and apply at most one visual update every 150ms;
     d) the bar and the number never change the width or height of the board or the panel (reserve their
        space even while there is no evaluation yet, with a neutral 50% bar and a "..." label);
     e) when the engine is switched off the bar is removed once, not repeatedly.
   - The same applies to any other progress or loading bar you find (page loading, saving status "Saving...",
     "Saved", chapter progress): keep it mounted, animate the change, and never blink. List each one you fixed
     and what caused it.

3. Fill the viewport height (docs/design/responsive.md, sections 1 and 2)
   - On desktop each of these screens is exactly 100dvh tall, with no vertical page scroll. Build it as a grid:
     row 1 the app nav (the floating bar, including its top margin), row 2 the breadcrumbs and toolbar, row 3
     (1fr) the content. Every child of the content row has min-height: 0.
   - The board area (between or beside the side columns) has container-type: size, and the board is
     width: min(100cqw, 100cqh) with aspect-ratio 1, so its size comes ONLY from the space left after the nav
     and the toolbar. The evaluation bar is placed beside the board and has exactly the board's height.
   - The left column (chapter list, game details) and the right column (moves, engine, comments) have FIXED
     widths (left 280 to 300px, right clamp(360px, 30vw, 480px)) and their own overflow-y: auto. They never
     affect the page height, and the board's size must not depend on them.
   - When the window height changes, the board must grow and shrink with it, smoothly, and chessground must
     redraw (ResizeObserver calling redrawAll) so pieces, arrows, circles, badges and coordinates stay aligned.
   - Under 1280px the chapter list becomes a chapter select above the board; from 900 to 1023px the board and
     the panel sit side by side; under 900px the board is full width and sticky at the top with 48px Prev and
     Next buttons under it, and the page may scroll. Use dvh, never vh.

Rules
- No new packages without asking me. No database changes. Use the shared components in src/components/ui/.
  Colors, fonts and sizes come only from docs/design/tokens.md.

When done
- List the files you changed, the controls you moved or kept that are not in the PNGs, and the flicker causes
  you found and fixed.
- Test at 1920x1080, 1440x900, 1366x768, 1280x720, 1024x768, 768x1024, 390x844 and 360x640 and at 125% and
  150% zoom. Give me a table of screen by size: "no page scroll" yes or no, and the board size. Say which
  combinations still scroll and why. Also resize the window height live and tell me the board followed it.
- Confirm that arrows, circles, badges and annotation colors still work and still align after resizing, and
  that the evaluation bar no longer flashes when I step through the moves with the engine on.
```
