# Prompt 11: board colors, square orientation and the merida pieces

Do this before deploying. Two things to do by hand first (Cursor cannot do them for you):

1. Download the merida piece set from Lichess (only that folder). In a terminal OUTSIDE your project:
   ```
   git clone --depth 1 --filter=blob:none --sparse https://github.com/lichess-org/lila.git lila-tmp
   cd lila-tmp
   git sparse-checkout set public/piece/merida
   ```
   Copy the folder `lila-tmp/public/piece/merida` into your project as `public/pieces/merida/`
   (it should contain wK, wQ, wR, wB, wN, wP and the b versions, as .svg files). Then delete `lila-tmp`.
2. Replace `docs/design/tokens.md` and `docs/product/decisions.md` in your repo with the ones from the zip.

```
Read AGENTS.md first (especially the "Design changes" rule), then docs/design/changes.md,
docs/design/tokens.md and docs/product/decisions.md.

IMPORTANT: I changed some layouts on purpose. Do not change anything except what this prompt asks.
Keep the existing board frame, sizes, spacing and every other layout exactly as they are now.

1. Fix the square colors (a bug)
   The checkerboard is wrong: the top-left square must be LIGHT and the bottom-right square must be
   LIGHT, with either board orientation. On a real board a1 is dark, h1 is light, a8 is light and h8
   is dark. A square is dark when (file index + rank index) is even, with files a to h as 0 to 7 and
   ranks 1 to 8 as 0 to 7 (a1 = 0 + 0 is dark; e4 = 4 + 3 = 7 is light; d4 = 3 + 3 = 6 is dark).
   Find where the board background is drawn (chessground's cg-board background, CSS or SVG) and fix
   it for ALL boards: the editor, the viewer, session mode and game detail. Flipping the board must keep
   the same colors for the same squares (top-left is light, bottom-right is light, in both orientations).
   Add a small test or a clearly documented check for a1, h1, a8, h8, e4 and d4.

2. Board theme: Lichess "blue" only
   - Light squares #dee3e6 and dark squares #8ca2ad (the Lichess blue board; no blue2 or blue3).
     Remove the old square colors. If the board uses an image or SVG background, replace it with the
     new colors; keep the same size and corner radius as now.
   - Last-move highlight: rgba(155, 199, 0, 0.41) over the from and to squares. Selected-square and
     legal-move dots can keep the existing style unless they clash with the new colors.
   - Arrows and the coloured highlights keep their current colors.

3. Piece set: merida
   - Remove the chessground cburnett piece CSS import. Use the SVG files in public/pieces/merida/
     and write the CSS that maps chessground's piece classes (piece.pawn.white and so on) to them. Check
     the real file names and extension in that folder first. If the folder is missing, stop and tell me.
   - The pieces must look right at every board size (phone to desktop) and in both orientations.
   - Update the About page credits: the merida set (Armando Hernandez Marroquin, from Lichess, with
     the license listed in Lichess's COPYING.md, which I will check), remove the cburnett credit if it
     is no longer used, and keep chessground, Stockfish and chess.js.
   - Add a line to docs/design/changes.md: "Board: Lichess blue colors, merida pieces (prompt 11)".

4. Coordinates (a to h and 1 to 8), like Lichess
   - Turn on chessground's built-in coordinates (the `coordinates` option) on every board, and style
     them to match Lichess:
     - The FILE letters sit along the bottom row, in the bottom-left corner of each bottom square. The
       RANK numbers sit along the right edge, in the top-right corner of each square of the right-hand
       column.
     - Board with WHITE at the bottom: the letters read a, b, c, d, e, f, g, h from left to right, and
       the numbers read 1 at the bottom up to 8 at the top.
     - Board FLIPPED (BLACK at the bottom): the letters read h, g, f, e, d, c, b, a from left to right,
       and the numbers read 1 at the top down to 8 at the bottom.
     - So the labels follow the pieces' real squares, and flipping the board reverses both rows of labels.
   - Color of each label: the OPPOSITE of its square. On a light square (#dee3e6) the label uses the dark
     square color (#8ca2ad); on a dark square (#8ca2ad) the label uses the light square color (#dee3e6).
   - Style: small bold text (about 11 to 12px at 560px board width; scale with the board so it stays
     proportional on phones), no background, pointer-events none, user-select none, and it must never
     cover a piece's click area or the move badges from the next prompt.
   - Check that the label of every square matches its real name: the bottom-left square is a1 for White
     at the bottom and h8 when flipped. Use the same corner colors check from point 1.

Rules
- No new packages. Keep the board component's props and behavior unchanged.

When done
- List the files you created and changed.
- Give me a checklist to test: the corner colors in both orientations on the editor, the viewer,
  session mode and game detail; pieces on a 360px phone and on a large desktop; moving a piece; the
  last-move highlight; the arrows; the coordinates in both orientations (white at the bottom: letters a to h left to right and numbers 1 to 8 bottom to top; flipped: letters h to a left to right and numbers 1 to 8 top to bottom) and their colors; and a build with no warnings about missing images.
```
