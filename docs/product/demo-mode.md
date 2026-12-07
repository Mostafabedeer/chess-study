# Demo mode (portfolio and community)

Goal: let anyone try the app without seeing real data. The real app stays invite-only.

## Two deployments, one codebase
| | Private app | Demo app |
| --- | --- | --- |
| Who | You and your students | Anyone (portfolio, community) |
| Supabase | Real project | Separate demo project with fake data only |
| `NEXT_PUBLIC_DEMO_MODE` | not set | `true` |
| Sign-up | Disabled | Disabled |
| Login page | Email and password | Same, plus "Try as coach" and "Try as student" |

Never point the demo deployment at the real Supabase project.

## What visitors see
- Login page buttons: **Try as coach** and **Try as student**. A click signs in as a ready-made demo account. No password is typed.
- A **Demo mode** banner on every screen: "Demo mode: sample data, resets every night" with a **Switch role** link (signs out of one demo account and into the other).
- Coach demo: dashboard, studies and editor, session mode, games database, students, comments.
- Student demo: my studies and the study viewer. The demo student has two assigned studies (one viewed, one new) and one answered comment.

## Demo accounts and restrictions
- Two users in the demo project: `demo-coach@example.com` and `demo-student@example.com`. Both have `profiles.is_demo = true`.
- Their passwords live only in server env vars (`DEMO_COACH_PASSWORD`, `DEMO_STUDENT_PASSWORD`, with `DEMO_COACH_EMAIL` and `DEMO_STUDENT_EMAIL`). The "Try as ..." button calls a server action that signs in. Never put these in client code.
- Database (migrations `0002` and `0010`): demo users cannot delete studies, chapters, games, categories, assignments, invites, or comments, and cannot create invites. They can create and edit, since data resets.
- App: hide or disable for demo users: change password, sign out of the demo pair except via "Switch role", invite student, delete actions, email sending, and PGN files above 200 KB.
- Demo data resets every night with `public.reset_demo_data()` (see `supabase/demo/demo_seed.sql`).

## Setup steps (demo project)
1. Create a second Supabase project for the demo. Turn off "Allow new users to sign up".
2. Apply all numbered migrations in `supabase/migrations/` to the demo project.
3. Create the two demo users in Authentication, then run `supabase/demo/demo_seed.sql`.
4. Deploy the same repo as a separate Vercel project with the demo Supabase URL and publishable key, server-only `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_DEMO_MODE=true`, and the server-only demo account credentials. Never reuse the private project's Supabase URL or keys.
5. Set a strong server-only `CRON_SECRET`; `vercel.json` schedules `/api/cron/reset-demo` nightly at 03:00 UTC. Alternatively, use the pg_cron command in the seed file.
6. Add the demo URL, a screen recording, and the GitHub link to your portfolio.
