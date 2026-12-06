# Prompt 2: board and PGN viewer

Run this only after prompt 1 works (you can sign in as the coach and the redirects are right).
Before you run it, in your terminal: `npm uninstall react-chessground` and `npm install chessground`. Then replace the stack line in AGENTS.md with the one from the zip.

```
Read AGENTS.md first, then docs/design/tokens.md, docs/screens/coach-studies.md (study editor
section), docs/screens/student.md (study viewer section), and look at these PNGs in
docs/design/images/: study-editor.png, student-viewer-desktop.png, student-viewer-phone.png.

Do build step 2 from docs/product/roadmap.md: the board component and a read-only PGN viewer
with move navigation. Do not build studies, chapters, the editor or any database screens yet.

Packages
- Use the `chessground` package (the Lichess board) directly in a small client component. Do not use
  react-chessground or any React wrapper (they lag behind React 19). If `react-chessground` is still
  in package.json, remove it.
- chess.js is already installed. You may add @mliebelt/pgn-parser to parse PGN into a tree with
  variations, comments and NAGs. Tell me if you need any other package.

Board look (from docs/design/tokens.md)
- Import chessground/assets/chessground.base.css and chessground/assets/chessground.cburnett.css.
  The cburnett CSS contains the piece images, so no image files are needed. Do NOT import
  chessground.brown.css.
- Write your own board theme CSS: light squares #e7e7e7, dark squares #7c8bb4, frame #3e4961 about
  12px with radius 6px. Chessground draws the board from a background image, so replace the
  board background with a CSS checkerboard in those colors (for example a repeating conic-gradient
  or an SVG data URI) on the `cg-board` element.
- Arrows use the arrow color #e8a33d. Highlight the last move with a light yellow overlay.

Build
1. src/lib/chess/pgn.ts: parse a PGN string (with optional FEN and SetUp headers) into a move tree:
   each node has san, from, to, fen after the move, ply, comment (text after the move), nags,
   and variations (arrays of nodes). Use chess.js to compute and validate the FEN of each node.
   Export helpers to get the main line, the next and previous node, and the node for a path.
   If the PGN is invalid, return a clear error instead of throwing.
2. src/components/board/ChessBoard.tsx (client): props fen, orientation, lastMove, shapes, viewOnly.
   Fluid width: full width on a phone, max 560px on desktop, always square. No moves allowed
   for now (viewOnly).
3. src/components/board/MoveList.tsx (client): shows the main line with move numbers in a
   monospace font, variations in parentheses on their own lines, comments in a muted color, the
   current move highlighted with the accent color (background accent, text accent-text).
   Clicking a move jumps to it.
4. src/components/board/PgnViewer.tsx (client): combines the board, the move list and navigation
   buttons (first, previous, next, last). Keyboard: Left and Right arrows move through the
   current line, Up and Down switch between a move and its variations. Show the comment for the
   current move. Desktop (1024px and up): board on the left, move list and comment on the right.
   Phone: board on top, big Prev and Next buttons (48px tall), then comment and move list.
5. A test page at /dev/board (coach only, and only when NODE_ENV is not "production") that renders
   PgnViewer with this PGN:
   1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 {The Najdorf.} 6. Be3 (6. Bg5 e6 7. f4)
   6... e5 7. Nb3 Be6 *
   and a second sample that starts from a FEN: 6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1 with 1. Rd8# 1-0.

Rules
- Client Components only for the interactive parts. Keep the PGN logic in plain TypeScript with no
  React so it can be tested.
- Real <button> elements with aria-labels, visible focus, 44px or larger touch targets.
- Respect the design: no new colors beyond docs/design/tokens.md.

When done
- List the files you created and changed.
- Add a few unit tests for pgn.ts if the project already has a test runner. If it does not, tell me
  and do not install one.
- Give me a short checklist to test: arrow keys, clicking a variation, the FEN sample, the phone width,
  and an invalid PGN.
- Do not start step 3.
```
