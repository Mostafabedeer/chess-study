# Chess Study App

A web app for a chess coach. The coach keeps studies (chapters of annotated PGN) and a game database, shares studies with students, and runs live sessions on the board instead of using ChessBase or Lichess.

## Read first

- `docs/README.md`: index of all docs.
- `docs/product/decisions.md`: product decisions. Read before building anything.
- `docs/product/demo-mode.md`: how the public demo works (separate deployment, fake data).
- `docs/screens/`: one file per group of screens (grouped by role: `coach-*.md`, `student.md`, `auth.md`). Read the file for the screen you build, with its PNG in `docs/design/images/`.
- `docs/design/tokens.md`: colors, type, spacing, board and pieces.
- `supabase/migrations/`: schema and row-level security (source of truth).
- `src/types/database.types.ts`: generated types. Run `supabase gen types typescript` after every migration.
- `docs/product/roadmap.md`: build order.

## Stack

Next.js (App Router) + TypeScript + Tailwind, Supabase (Postgres, Auth, RLS), `@supabase/ssr`, `chess.js`, `chessground` (used directly in a small client component; no React wrapper), Stockfish WASM in a web worker, Vercel.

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
- Licensing: `chessground` and the cburnett pieces are GPL. Keep the repo public under a GPL-compatible license (for example GPL-3.0) and credit Lichess and Colin M.L. Burnett in the app (About or licenses page).
