# Prompt 10: demo mode and deployment

Run this only after the migrations are in `supabase/migrations/`, the security review is clean, and
you committed everything from prompt 9.
Before you run it, create the SECOND Supabase project (the demo one) and run `0001` to `0006` on it, the
same way as for the private project. Do not run the demo seed on the private project.

```
Read AGENTS.md first (especially the "Design changes" rule), then docs/design/changes.md,
docs/product/decisions.md, docs/product/demo-mode.md, docs/screens/auth.md, docs/screens/states.md,
docs/product/security-checklist.md, supabase/demo/demo_seed.sql and README.md.

IMPORTANT: do not restyle or re-layout any existing screen. Only add what this prompt asks for.

Do build step 9 from docs/product/roadmap.md: finish the public demo and prepare both deployments.
The demo is the SAME code with NEXT_PUBLIC_DEMO_MODE=true, a separate Supabase project and fake data.
When NEXT_PUBLIC_DEMO_MODE is not "true", none of the demo features may render or be reachable.

1. Check what already exists (the demo buttons, the banner and "Switch role" were built in prompt 1)
   and complete the rest:
   - Demo sign-in Server Actions for the coach and the student, using the DEMO_* variables only on the
     server. "Switch role" signs out and into the other demo account.
   - Rate-limit the two demo sign-in actions per IP (for example 10 per 10 minutes), using a small
     in-memory limiter. Tell me about its limits on serverless hosting; do not add a package without asking.
   - In demo mode hide or disable: delete actions, inviting students, revoking invites, the password
     section in settings, sending any email (never call Resend), and PGN uploads over 200 KB. Show a
     short tooltip "Disabled in the demo" on disabled buttons.
   - Demo users must not be able to change their own role or is_demo (already blocked by RLS; do not
     send those fields).

2. Demo landing page: when demo mode is on, "/" shows a public page (outside the signed-in layout):
   the app name, a one-sentence description, three short feature points (studies with annotations,
   sharing with students and private questions, session mode with an engine), "Try as coach" and "Try as
   student" buttons, a link to the GitHub repository and a link to /about. Use the existing design
   tokens, make it responsive and fast, and add a title, description and favicon. When demo mode is
   off, "/" keeps redirecting to /login (or the right dashboard).

3. Nightly reset: add the route handler app/api/cron/reset-demo/route.ts, which exists only in demo mode.
   It requires the header "Authorization: Bearer <CRON_SECRET>", and returns 404 when demo mode is off.
   It calls the database function public.reset_demo_data() with the admin client (rpc). Add vercel.json
   with a daily cron at 03:00 UTC for this route. Return a small JSON result and never log secrets.

4. Search engines: add robots metadata so every signed-in page is "noindex, nofollow", and allow
   indexing only for the demo landing page and /about in the demo deployment. In the private deployment
   everything is noindex. Add a robots.txt that matches.

5. Environment: add src/lib/env.ts that validates the environment variables on the server and fails
   with a clear message that names the missing variable. In demo mode it also requires the DEMO_* and
   CRON_SECRET variables; outside demo mode it must not require them. Update .env.example.

6. Deployment guide: write docs/product/deployment.md with step-by-step instructions I can follow for
   BOTH deployments on Vercel:
   - Private app: Vercel project, environment variables (list each one and which Supabase project it
     points to), the Supabase Auth settings (Site URL, redirect URLs, sign-ups off, confirm email on),
     and the custom SMTP recommendation for invite and reset emails.
   - Demo app: a second Vercel project from the same repository, its own environment variables
     (including NEXT_PUBLIC_DEMO_MODE=true, the DEMO_* variables and CRON_SECRET), the demo Supabase
     project setup in order (migrations, create the two demo users, run demo_seed.sql, the grant to
     service_role), and how to test the cron route by hand.
   - A launch checklist: no secret in the repository or its history, repository public with the GPL
     license, the two apps point at different Supabase projects, demo banner visible, demo buttons work,
     a student on the private app cannot see anything unassigned.

Rules
- Server-only code stays server-only (`import "server-only"`). Never put CRON_SECRET, SUPABASE_SECRET_KEY
  or the DEMO_* passwords in client code or in logs.
- No new packages without asking. Keep files small. Do not change the database schema unless you find a
  real bug; if you do, write a new numbered migration and tell me.

When done
- List the files you created and changed.
- Give me a checklist to test with NEXT_PUBLIC_DEMO_MODE=true on my machine: the landing page, both
  demo buttons, Switch role, the banner, disabled buttons and tooltips, an oversized PGN, the cron route
  with and without the secret, and then with demo mode off: "/" redirects, no demo buttons, no banner,
  and /api/cron/reset-demo returns 404.
- Run `next build` and `lint` and tell me the result.
```
