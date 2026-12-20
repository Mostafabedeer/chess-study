# Chess Study App

A web app for a chess coach. The coach keeps studies (chapters of annotated PGN) and a game database, shares studies with students, and runs live sessions on the board instead of using ChessBase or Lichess.

## Read first

- `docs/README.md`: index of all docs.
- `docs/product/decisions.md`: product decisions. Read before building anything.
- `docs/product/demo-mode.md`: how the public demo works (separate deployment, fake data).
- `docs/screens/`: one file per group of screens (grouped by role: `coach-*.md`, `student.md`, `auth.md`). Read the file for the screen you build, with its PNG in `docs/design/images/`.
- `docs/design/tokens.md`: the "midnight" design system (colors, fonts, components, board and move-quality colors).
- `docs/design/responsive.md`: how screens adapt. Board screens fill the viewport height with no page scroll on desktop.
- `docs/design/changes.md`: layout changes the owner made on purpose. These win over the PNGs.
- `supabase/migrations/`: schema and row-level security (source of truth).
- `src/types/database.types.ts`: generated types. Run `supabase gen types typescript` after every migration.
- `docs/product/roadmap.md`: build order.

## Stack

Next.js (App Router) + TypeScript + Tailwind, Supabase (Postgres, Auth, RLS), `@supabase/ssr`, `chess.js`, `react-chessboard` (behind the owned board wrapper), Stockfish WASM in a web worker, Vercel.

## Key rules

- Roles: `coach` and `student`. Students only see studies assigned to them. Enforce this in RLS, not only in the UI.
- The engine is coach only. Students never see engine output.
- No search by position in the games database.
- Demo mode exists only when `NEXT_PUBLIC_DEMO_MODE=true` (separate deployment and Supabase project). Never show the demo buttons or banner in the private app, and never connect the demo app to the real database.
- Demo account passwords are server-only env vars; sign in to demo accounts only from a server action.
- In demo mode, hide or disable destructive actions: delete, invite, change password.
- Never expose the Supabase secret key (`SUPABASE_SECRET_KEY`, formerly the service role key) to the browser. Use it only in server code.
- Server Components for reading data; Client Components only for the board, editor and other interactive parts.
- One route per screen, as listed in `docs/screens/README.md`.
- Real `<button>`, `<a>`, `<label>` + `<input>`; contrast 4.5:1 or more; touch targets 44px or more on student screens.
- Student screens are responsive: both a phone layout and a desktop layout exist in `docs/design/images/` (`*-phone.png`, `*-desktop.png`). Coach editor and session mode are desktop first.
- Commit after each working slice with a clear message. New schema changes go in a new numbered migration; never edit one that has run.

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable key, safe in the browser)
- `SUPABASE_SECRET_KEY` (server only)
- `NEXT_PUBLIC_DEMO_MODE` (`true` only on the demo deployment)
- `DEMO_COACH_EMAIL`, `DEMO_COACH_PASSWORD`, `DEMO_STUDENT_EMAIL`, `DEMO_STUDENT_PASSWORD` (server only, demo deployment only)
  Never commit `.env.local`. Keep `.env.example` with the names and no values.
- Next.js 16: the request interceptor file is `proxy.ts` (formerly `middleware.ts`). Follow the installed Next.js version, and check `node_modules/next/dist/docs` or the official docs when unsure.
- Licensing: do not add GPL, AGPL, LGPL, or non-commercial assets to the private product. The board uses `react-chessboard` with its built-in Cburnett pieces under BSD 3-Clause; keep their notice in `THIRD_PARTY_NOTICES.md`. Stockfish remains under legal review. Next's optional Sharp package is reported in the dependency inventory, not used by safe image optimization, and excluded from generated server traces.
- Design changes: the owner has changed some layouts since the PNGs were exported. The existing code (and `docs/design/changes.md`) is the source of truth for any screen that already exists, EXCEPT the board screens (study editor, session mode, game session, game detail, student viewer), whose layout follows the redesign PNGs. Never restyle, re-layout or "restore" an existing screen to match a PNG. When a task touches an existing screen, keep its current look and only add what the task asks for. If unsure whether a difference is intended, ask.
- Board screens (editor, sessions, game detail, student viewer) are exactly one viewport tall on desktop: the board is the largest square that fits, only the side panels scroll, and the page never scrolls vertically. Use dvh units. See `docs/design/responsive.md`.
- Visual design: follow `docs/design/tokens.md` (midnight navy, one periwinkle accent, Newsreader headings, Inter text, floating nav bar, cards with 1px borders). Use shared components in `src/components/ui/`; do not style screens one by one with ad-hoc values.
- Restyling never changes behavior: keep the board, drawing arrows and circles, move annotations, routes and data logic exactly as they are (see `docs/design/changes.md`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
