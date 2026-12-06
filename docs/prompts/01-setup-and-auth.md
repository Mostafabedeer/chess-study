# Prompt 1: project setup and auth

Paste the block below into your AI assistant (Cursor agent mode) from the repo root.
Before you run it: `.env.local` is filled in, the migrations have run, and `src/types/database.types.ts` exists.

```
Read AGENTS.md first, then docs/product/decisions.md, docs/product/demo-mode.md,
docs/design/tokens.md, docs/screens/auth.md, docs/design/images/README.md and supabase/migrations/.

Do build step 1 from docs/product/roadmap.md: project setup, Supabase client and auth.
Do not build any other screen yet. Check the installed versions in package.json
(Next.js 16, React 19, Tailwind) and follow their current conventions, not older ones.

Setup
- The packages @supabase/ssr and @supabase/supabase-js are already installed. Do not add other packages without telling me.
- Add the design tokens from docs/design/tokens.md as theme colors (background, panel, panel-2, border, text, text-soft, text-muted, accent, accent-text, arrow). With Tailwind v4 define them in globals.css with @theme; with v3 use tailwind.config. Set the page background and text color from them.
- Create .env.example with the variable names from AGENTS.md and no values.
- Create src/lib/supabase/client.ts (browser client), server.ts (server components, route handlers and actions) and admin.ts (secret key, server only; add `import "server-only"` so it can never be bundled for the browser).
- Use NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the browser and server clients, and SUPABASE_SECRET_KEY only in admin.ts.
- Type the clients with src/types/database.types.ts.

Auth screens (follow docs/screens/auth.md; the matching PNGs are login.png, forgot-password.png and student-accept-invite.png in docs/design/images/)
1. /login: email and password, "Sign in", "Forgot password?" link. No sign-up link.
2. /forgot-password: email field and "Send reset link". Always show the same success message, whether or not the email exists.
3. /accept-invite/[token]: look up the invite with the admin client. Reject it if it is expired (expires_at) or already used (accepted_at). Show the email read-only, ask for a password (8+ characters), create the user with the admin client, mark the invite accepted, sign them in, and redirect to /my-studies. Show a clear message for an invalid or expired link.
4. Route protection: use proxy.ts (Next.js 16's replacement for middleware.ts). Every route except /login, /forgot-password and /accept-invite/* requires a signed-in user. Validate the session with supabase.auth.getClaims() or getUser(); never trust getSession() alone on the server. After sign-in send the coach to /dashboard and the student to /my-studies, using profiles.role. Students must not be able to open coach routes (/dashboard, /studies, /games, /students, /comments, /session, /settings), and the coach must not be locked out of student routes. Create a simple placeholder page for /dashboard and /my-studies that just shows the user's name and role and a "Sign out" button, so I can test the redirects. Do not build the real screens.
5. Demo buttons: only when NEXT_PUBLIC_DEMO_MODE is "true", show an "or" divider and two secondary buttons under the login form, "Try as coach" and "Try as student". Each calls a server action that signs in with DEMO_COACH_EMAIL / DEMO_COACH_PASSWORD or DEMO_STUDENT_EMAIL / DEMO_STUDENT_PASSWORD. Also show the demo banner from docs/screens/states.md on every screen when demo mode is on, with a "Switch role" link. When demo mode is off, none of this may render or be reachable.

Rules
- Server Components by default; Client Components only where needed.
- Never expose SUPABASE_SECRET_KEY or the DEMO_* passwords to the browser, and do not log them.
- Real <label> and <button>, visible focus rings, 44px touch targets, text contrast of 4.5:1 or more.
- Keep files small and put shared auth helpers in src/lib/auth/.

When done
- List the files you created and changed.
- Give me a short checklist to test: signing in as the coach, a signed-out visitor opening /dashboard, a student opening a coach route, a wrong password, an expired invite, and demo mode on and off.
- Do not start step 2.
```
