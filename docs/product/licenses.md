# Third-party licenses (private, commercial product)

Decision: the source code is private and the product is sold as a subscription. This inventory is not legal advice; counsel must review it before the first payment.

## Current inventory and decisions

| Component | Purpose | License / evidence | Status |
| --- | --- | --- | --- |
| `react-chessboard` 5.12.4 | Board implementation | MIT in package metadata and README; its built-in default piece paths match the Cburnett SVG artwork | Used behind `src/lib/board/board.ts` |
| Cburnett chess-piece artwork | Built-in board pieces | Wikimedia Commons file pages list BSD among the offered licenses; author Colin M.L. Burnett | Used under BSD 3-Clause; exact Commons wording is a marked placeholder in `THIRD_PARTY_NOTICES.md` pending owner paste |
| `chess.js` 1.4.0 | Chess rules and PGN move validation | BSD-2-Clause in package metadata | Used |
| `@mliebelt/pgn-parser` | PGN parsing | Not present in `package.json`, `package-lock.json`, or application imports | Not used; `src/lib/chess/pgn.ts` is the project-owned parser |
| `stockfish` 19.0.1 | Coach-only analysis worker | GPL-3.0 in package metadata | Sole allowlist entry; legal/owner decision pending |
| `@img/sharp-win32-x64` 0.35.6 (optional) | Next.js image optimization platform package | `Apache-2.0 AND LGPL-3.0-or-later` in package metadata | Safe image mode avoids using Sharp; trace exclusions remove Sharp and `@img` package files from Next's server and route traces. The packages remain visible in the dependency inventory and need review after Next upgrades |
| `caniuse-lite` 1.0.30001830 | Browser compatibility data | CC-BY-4.0 in package metadata | Attribution notice and package license text are included in `THIRD_PARTY_NOTICES.md` |
| Next.js, React, Supabase client and other production packages | Framework and application runtime | Generated package-by-package from `package-lock.json` and installed package metadata | See `docs/product/dependency-licenses.md` and `THIRD_PARTY_NOTICES.md` |
| Inter and Newsreader | UI fonts | SIL Open Font License (OFL) as documented by the font sources | Keep existing font credit; the fonts are not npm dependencies |

Release constraint: no GPL, AGPL, or LGPL component may ship in the distributed app. The generated inventory includes all production dependency entries, marks optional packages, and reports packages with missing or unusual license metadata. It embeds each installed package's top-level `LICENSE`, `LICENCE`, `COPYING`, or `NOTICE` file when present. `npm run licenses:check` gates required (non-optional) GPL-family packages against the allowlist; optional packages remain visible and require review before use or deployment. Current exceptions/findings are Stockfish (GPL-3.0), optional Sharp metadata (LGPL-3.0-or-later; excluded from generated Next traces by config), and `caniuse-lite` (CC-BY-4.0 attribution). The Stockfish allowlist entry is pending an owner/legal decision, not a release approval.

## Cburnett evidence and notice

`react-chessboard` 5.12.4's `dist/index.esm.js` defines `defaultPieces` and uses it when no `pieces` option is passed. The bundled white pawn path starts `m 22.5,9 c -2.21,0 -4,1.79 -4,4 0,0.89 0.29,1.71 0.78,2.38`, matching the user-supplied Cburnett path after SVG punctuation/spacing normalization; the white king renderer has the crown and cross paths at `dist/index.esm.js:4628`. No Cburnett attribution comment was found adjacent to `defaultPieces`. The package README and LICENSE identify the library as MIT © Ryan Gregory but do not credit the artwork. Commons pages for `Chess_plt45.svg` and `Chess_klt45.svg` identify Cburnett and display a BSD license option. The exact BSD text could not be retrieved intact from the Commons response; `THIRD_PARTY_NOTICES.md` therefore has a conspicuous placeholder, not reconstructed legal wording. Replace it with the exact text from the linked Commons page before release.

## Stockfish decision

1. Run it on our server instead of in the browser: GPLv3 (unlike AGPL) applies when a program is distributed, and a server-side program is not handed to users. This is my understanding; confirm with a lawyer. Cost: CPU on our side per analysis.
2. Keep it in the browser as a clearly separate program (a Web Worker with its own license notice and a link to the exact source we build from), talking to the app only through messages. Whether that is sufficient is a legal question.
3. Use a different engine or a cloud evaluation service with a commercial license.

Until decided, keep the engine behind `src/lib/chess/engine.ts` and coach-only.

## Rules

- `npm run licenses` regenerates `docs/product/dependency-licenses.md`, `THIRD_PARTY_NOTICES.md`, and the public copy at `public/THIRD_PARTY_NOTICES.md` from package metadata and license files.
- `npm run licenses:check` must pass; only Stockfish may appear in the allowlist. Do not treat optional GPL-family packages as approved: they remain reported for review.
- The About screen links to the published notices. Keep third-party artwork and dependency credits there.
- Do not accept outside code contributions without a contributor agreement.
- If the repository was ever public under the GPL, those older versions stay available to those who received them; ask counsel about future licensing.
