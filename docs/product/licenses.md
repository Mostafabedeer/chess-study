# Third-party licenses (private, commercial product)

Decision: the source code is private and the product is sold as a subscription. Not legal advice; a lawyer must review this before the first payment.

## The rule

GPL components require that the app's source be available to its users under the GPL. That is not compatible with a private commercial app, so every GPL component must be replaced or isolated. Permissive licenses (MIT, BSD) allow commercial use with a copyright notice.

## Inventory and plan

The generated production dependency inventory is `docs/product/dependency-licenses.md` (`npm run licenses`). `npm run licenses:check` fails when an installed GPL-family production dependency is not in `docs/product/license-allowlist.json`. The allowlist is temporary and should be empty after the planned replacements and legal decisions.

Add an exception only deliberately: use the exact package name and include why it is accepted temporarily plus the prompt or owner/legal decision that will remove it. Then run `npm run licenses:check`; do not use broad wildcard entries.

| Component                                          | Used for                            | License                                                                                                                | Plan                                                                                                                                                                                                                                                        |
| -------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| chessground                                        | board and drawing                   | GPL-3.0-or-later (confirmed)                                                                                           | Replace with react-chessboard (prompt 26). Do not copy chessground code or CSS.                                                                                                                                                                             |
| merida pieces                                      | piece images                        | GPL-2.0-or-later as listed by Lichess                                                                                  | Replace (prompt 27).                                                                                                                                                                                                                                        |
| cburnett pieces                                    | candidate replacement               | triple-licensed GFDL, BSD and GPL by the author (confirmed); the BSD option is permissive and needs a copyright notice | Use under the BSD license, with the notice (prompt 27). Download the originals from Wikimedia Commons, do not redraw them.                                                                                                                                  |
| react-chessboard                                   | the new board (chosen by the owner) | MIT (confirmed on its repository)                                                                                      | Use it. Pin the version. Check its own dependencies (for example the drag and drop library) with `npm run licenses`. Its built-in piece artwork has an unclear origin: do NOT use the built-in pieces until their license is verified; pass our own pieces. |
| cm-chessboard                                      | alternative board                   | code MIT, but its Staunty pieces are CC BY-NC-SA (non-commercial)                                                      | Avoid the bundled pieces.                                                                                                                                                                                                                                   |
| Stockfish (browser worker)                         | analysis                            | GPL-3.0 (confirmed by installed package metadata)                                                                      | Decision needed with a lawyer (below); worker remains coach-only and isolated behind `src/lib/chess/engine.ts`.                                                                                                                                             |
| Next.js `sharp` platform packages                  | image optimization                  | `sharp` is Apache-2.0; installed Windows binary is Apache-2.0 AND LGPL-3.0-or-later                                   | Temporary exception: review with a lawyer or replace/disable the Sharp image optimizer before launch. Optional platform variants are in the allowlist.                                                                                                      |
| chess.js                                           | rules, PGN                          | BSD-2-Clause                                                                                                           | Keep.                                                                                                                                                                                                                                                       |
| @mliebelt/pgn-parser                               | PGN parsing                         | Not installed (not in `package-lock.json`)                                                                              | No third-party parser package is currently used; PGN parsing is implemented in `src/lib/chess/pgn.ts`.                                                                                                                                                       |
| Next.js, React, Supabase client, Inter, Newsreader | framework, fonts                    | MIT or OFL                                                                                                             | Keep.                                                                                                                                                                                                                                                       |

## GPL package imports and runtime paths

- `src/lib/board/board.ts` is the only module that imports `chessground` and its base CSS. Board components and tests import only the adapter's `BoardShape` type; they do not import `chessground` directly.
- `src/styles/board/pieces.css` is the only source stylesheet that references the Merida SVG assets under `public/pieces/merida/`.
- Stockfish has no JavaScript package import: `scripts/copy-stockfish.mjs` copies its worker and WASM from `node_modules/stockfish/bin/` into `public/engine/`, and `src/lib/chess/engine.ts` is the only runtime module that constructs the worker. `EnginePanel` is used only by coach screens; student screens do not load it or the engine runtime. Type-only `EngineLine` imports do not add a runtime dependency.
- `sharp` is reached transitively through `next` and includes optional LGPL-licensed native/libvips platform packages. The generated report reflects the installed platform; the lockfile includes variants for other operating systems, which are also recorded in the allowlist pending the decision above.

## Stockfish options

1. **Run it on our server** instead of in the browser: GPLv3 (unlike AGPL) applies when a program is distributed, and a server-side program is not handed to users. This is my understanding; confirm with a lawyer. Cost: CPU on our side per analysis.
2. **Keep it in the browser as a clearly separate program** (a Web Worker with its own license notice and a link to the exact source we build from), talking to the app only through messages. Many sites do this, but whether it is enough is a legal question.
3. **Use a different engine or a cloud evaluation service** with a commercial license.
   Until decided, keep the engine behind `src/lib/chess/engine.ts` and coach-only (already true).

## Rules from now on

- `npm run licenses:check` must pass (empty allowlist when the replacements are done).
- Keep a notices page (`/about`) and a THIRD_PARTY_NOTICES file with the MIT and BSD notices.
- Do not accept outside code contributions without a contributor agreement.
- If the repository was ever public under the GPL, those older versions stay available to those who received them; new private code can be licensed as you choose only if you own it and it no longer depends on GPL parts. Ask the lawyer.
