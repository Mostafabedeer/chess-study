# Prompt 27: switch to the built-in pieces (after verifying), notices, PGN parser check

Run after prompt 26. No download is needed. Prompt 26 keeps the merida files for now so nothing changes visually; this prompt removes them.

```
Read AGENTS.md first, then docs/product/licenses.md and docs/design/tokens.md.

IMPORTANT: the app is private and commercial. No visual change except the piece artwork.

1. Verify the built-in pieces of react-chessboard. I believe they are the cburnett set (by Colin M.L. Burnett).
   Prove it before relying on it:
   - Find where the package defines its default pieces in node_modules/react-chessboard (the source or the
     built files). Search them for the white pawn path that starts with
     "M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38" and for the white king's crown and cross, which are
     characteristic of the cburnett artwork. Also read the package README, LICENSE and any comment near the
     pieces for credits.
   - Report what you found, with excerpts. If the artwork is NOT cburnett, or if you cannot tell where it comes
     from, STOP and tell me; do not remove anything.
2. If it is confirmed to be cburnett: stop passing our own pieces to the board (remove the `pieces` option and
   the wiring to public/pieces/merida/), delete the merida files and every reference to them, and check that the
   board looks right on every screen at 390 and 1440 wide, including the annotation badge and arrows.
3. Notices (the app is distributed to users, so the notices must ship):
   - Create THIRD_PARTY_NOTICES.md with an entry for the cburnett pieces: the author (Colin M.L. Burnett), that
     we use them under the BSD license, and the full BSD license text exactly as published on the Wikimedia Commons
     file page for the pieces (for example the page of File:Chess_klt45.svg). If you cannot fetch the exact text,
     leave a clearly marked placeholder, tell me, and I will paste it; never write the legal text from memory.
   - Add entries for every production dependency that requires a notice (MIT and BSD packages, react-chessboard
     and its own dependencies, chess.js, Next.js, React, Supabase client) generated from their package metadata.
   - Show a link to the notices on /about and update the About credits: remove merida and chessground, add the
     piece credit and the MIT and BSD credits.
4. PGN parser: check the license of @mliebelt/pgn-parser (and any other parser in use). If it is GPL-family or
   unclear, replace it with our own small PGN tree parser written from scratch behind the same function
   signatures (headers, moves, variations, comments, NAGs, [%cal] and [%csl]) with tests. Do not copy code from GPL
   sources.
5. Run `npm run licenses:check`. The allowlist may now only contain stockfish (documented as pending a decision in
   docs/product/licenses.md). Report every production dependency whose license is not MIT, BSD, ISC, Apache-2.0,
   OFL or similar, and fix or list it. Update docs/product/licenses.md with the results.

When done
- List the files changed, the evidence from step 1, and the license check output.
- Confirm the pieces look right on all board screens and that lint and build pass.
```
