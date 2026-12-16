# ChessStudy

ChessStudy is a private chess-study app for a coach and invited students. Coaches
organize annotated PGN chapters, share studies, review student comments, analyze
games, and run sessions. Students see only their assigned studies.

## Stack

- Next.js 16 App Router, React, TypeScript, Tailwind CSS
- Supabase Postgres and Auth, using `@supabase/ssr`
- `chess.js`, `react-chessboard` (through the owned board wrapper), and Stockfish WASM

## Design system

The app uses the shared midnight design system: deep navy surfaces, periwinkle
accents, Newsreader headings, Inter text, and reusable controls from
`src/components/ui/`. Tokens live in `docs/design/tokens.md`; responsive rules
and intentional differences from the reference images are documented in
`docs/design/responsive.md` and `docs/design/changes.md`.

## Run locally

Requirements: Node.js 20.9 or later and npm.

1. Create `.env.local` with the variables listed below. Fill in the Supabase
   project URL and publishable key. Keep `SUPABASE_SECRET_KEY` server-only.
2. Install dependencies and start the development server:

   ```sh
   npm install
   npm run dev
   ```

3. Open <http://localhost:3000>. Sign in using an account in your Supabase
   project; public sign-up is disabled.

Useful checks:

```sh
npm run lint
npx tsc --noEmit
npm run build
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase publishable key |
| `SUPABASE_SECRET_KEY` | Server-only key for invite acceptance and demo resets |
| `NEXT_PUBLIC_SITE_URL` | Canonical app URL used for invitation and password-reset links |
| `NEXT_PUBLIC_DEMO_MODE` | Set to `true` only for the separate demo deployment |
| `DEMO_COACH_EMAIL`, `DEMO_COACH_PASSWORD` | Server-only demo coach credentials |
| `DEMO_STUDENT_EMAIL`, `DEMO_STUDENT_PASSWORD` | Server-only demo student credentials |
| `CRON_SECRET` | Server-only bearer secret for the demo reset cron route |

Copy `.env.example` to `.env.local` and fill in the values for the intended
deployment. Never commit `.env.local` or put `SUPABASE_SECRET_KEY` in browser
code.

## Database

The database schema and RLS policies are the source of truth and must be applied
to the matching Supabase project before running the app. The numbered SQL files
in `supabase/migrations/` are applied in order. Never point the demo deployment
at the private app's Supabase project.

Link the Supabase CLI to the intended project, review the migrations, and apply
them:

```sh
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Regenerate the public database types after schema changes:

```sh
npx supabase gen types typescript --project-id YOUR_PROJECT_REF --schema public > src/types/database.types.ts
```

## Demo deployment

Demo mode is enabled only with `NEXT_PUBLIC_DEMO_MODE=true` on a separate
deployment and Supabase project seeded with fake data. Visitors use the
server-side “Try as coach” / “Try as student” actions; there is no public
sign-up. Demo data is intended to reset nightly, and destructive actions,
invites, and password changes are restricted. See
[`docs/product/demo-mode.md`](docs/product/demo-mode.md).

The Vercel Cron schedule in `vercel.json` calls the demo-only
`/api/cron/reset-demo` route daily at 03:00 UTC; set a strong `CRON_SECRET` on
the demo deployment. The reset uses the server-only Supabase secret key.

## Documentation and prompts

- [`docs/product/`](docs/product): product decisions, roadmap, and demo-mode
  contract.
- [`docs/screens/`](docs/screens): behavior and routes, grouped by role.
- [`docs/design/`](docs/design): visual tokens, PNG references, and owner-made
  changes that should not be reverted to the original screenshots.
- [`docs/prompts/`](docs/prompts): implementation prompts for build slices.
- [`docs/product/security-checklist.md`](docs/product/security-checklist.md):
  manual authorization and RLS verification steps.

## Licensing

Third-party credits and license references are listed on the signed-in
[`About and licenses`](app/about/page.tsx) page. The repository-level license
has not been added; confirm the project's license before creating that file.
