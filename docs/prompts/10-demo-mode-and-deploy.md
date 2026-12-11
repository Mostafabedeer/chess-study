# Demo mode (portfolio and community)

Goal: let anyone try the app without seeing real data. The real app stays invite-only.

## Two deployments, one codebase

|                         | Private app           | Demo app                                       |
| ----------------------- | --------------------- | ---------------------------------------------- |
| Who                     | You and your students | Anyone (portfolio, community)                  |
| Supabase                | Real project          | Separate demo project with fake data only      |
| `NEXT_PUBLIC_DEMO_MODE` | not set               | `true`                                         |
| Sign-up                 | Disabled              | Disabled                                       |
| Login page              | Email and password    | Same, plus "Try as coach" and "Try as student" |

Never point the demo deployment at the real Supabase project.

## What visitors see

- Login page buttons: **Try as coach** and **Try as student**. A click signs in as a ready-made demo account. No password is typed.
- A **Demo mode** banner on every screen: "Demo mode: sample data, resets every night" with a **Switch role** link (signs out of one demo account and into the other).
- Coach demo: dashboard, studies and editor, session mode, games database, students, comments.
- Student demo: my studies and the study viewer. The demo student has two assigned studies (one viewed, one new) and one answered comment.

## Demo accounts and restrictions

- Two users in the demo project: `demo-coach@example.com` and `demo-student@example.com`. Both have `profiles.is_demo = true`.
- Their passwords live only in server env vars (`DEMO_COACH_PASSWORD`, `DEMO_STUDENT_PASSWORD`, with `DEMO_COACH_EMAIL` and `DEMO_STUDENT_EMAIL`). The "Try as ..." button calls a server action that signs in. Never put these in client code.
- Database (migration `0002`): demo users cannot delete studies, chapters, games, categories or assignments, and cannot create invites. They can create and edit, since data resets.
- App: hide or disable for demo users: change password, sign out of the demo pair except via "Switch role", invite student, delete actions, email sending, and PGN files above 200 KB.
- Demo data resets every night with `public.reset_demo_data()` (see `supabase/demo/demo_seed.sql`).

## Setup steps (demo project)

1. Create a second Supabase project for the demo. Turn off "Allow new users to sign up".
2. Run `0001_init.sql` and `0002_demo_and_invites.sql`.
3. Create the two demo users in Authentication, then run `supabase/demo/demo_seed.sql`.
4. Schedule the nightly reset with pg_cron (command is in the seed file).
5. Deploy the same repo as a second Vercel project with the demo env vars.
6. Add the demo URL, a screen recording, and the GitHub link to your portfolio.

## Nightly reset options

- pg_cron inside the demo Supabase project (command in `supabase/demo/demo_seed.sql`), or
- a Vercel Cron job that calls `/api/cron/reset-demo` (protected by `CRON_SECRET`), which runs `reset_demo_data()` with the secret key. This is the default in the prompts.

Supabase free projects pause after about a week without activity. The nightly reset counts as activity and keeps the demo awake; check the project in the dashboard now and then.
