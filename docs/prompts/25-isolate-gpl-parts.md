# Prompt 25: keep the GPL parts replaceable and track licenses

Run this any time before launch. It changes no behavior and no look. It only moves GPL libraries behind thin wrappers so they can be replaced later, and adds a license check.

```
Read AGENTS.md first, then docs/product/licenses.md and docs/design/changes.md.

IMPORTANT: no behavior change and no visual change. Never alter the board's behavior, drawing, annotations,
live sessions or any route. This is a refactor plus a tool.

1. Board wrapper: all use of the `chessground` package must live in ONE module (src/lib/board/). Define a small
   TypeScript interface for what the app needs from a board (set position or fen, orientation, last move,
   shapes, movable or not with legal moves, events for move, shape change and resize, redraw, destroy) and
   implement it with chessground. Every component (editor, viewer, sessions, game detail, live student view)
   must use the interface, never import chessground directly. Keep the board CSS (squares, coordinates, pieces
   mapping) in one folder, src/styles/board/.
2. Engine wrapper: the Stockfish worker and its files are used only through src/lib/chess/engine.ts. Check that
   nothing else imports Stockfish or its files, and that no student route loads them.
3. Pieces: the merida files and the CSS that maps them are referenced from one place only, so another set can be
   dropped in by changing that one place.
4. License inventory script (no new packages): add `npm run licenses`, a Node script that walks node_modules
   (production dependencies only), reads each package's license field, and prints a table: name, version,
   license. Write the result to docs/product/dependency-licenses.md. Mark any license that contains GPL, AGPL
   or LGPL, or that is missing or unknown. Add `npm run licenses:check`, which fails when a production
   dependency has a GPL-family license that is not in an allowlist file (docs/product/license-allowlist.json)
   listing, for each entry, the package, why it is accepted for now, and which prompt removes it. The source is
   private, so the goal is an EMPTY allowlist. Start with chessground (removed by prompt 26), the merida piece files
   (prompt 27) and stockfish (decision in docs/product/licenses.md). Explain how to add an entry on purpose.
5. Update docs/product/licenses.md with what the script finds (correct any row marked "verify" if the package
   metadata confirms it), and list every place that imports a GPL package.

Rules
- No new packages. Do not change versions. Do not change any import outside what the wrappers need.

When done
- List the files you changed, the places that previously imported chessground or Stockfish directly, and the
  output of `npm run licenses:check`.
- Confirm with a build and a quick manual test that the board, drawing, annotations, engine and live sessions
  behave exactly as before.
```
