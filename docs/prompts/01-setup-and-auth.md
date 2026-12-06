# Prompt 1: project setup and auth

Paste this into your AI assistant (Cursor agent mode) from the repo root.

```
Read AGENTS.md first, then docs/product/decisions.md, docs/product/demo-mode.md,
docs/design/tokens.md, docs/screens/auth.md and supabase/migrations/.

Do build step 1 from docs/product/roadmap.md: project setup, Supabase client and auth.
Do not build any other screen yet.

Setup
- The project already uses Next.js (App Router), TypeScript and Tailwind. Install @supabase/ssr and @supabase/supabase-js.
- Add the design tokens from docs/design/tokens.md as Tailwind theme colors (background, panel, panel-2, border, text, text-soft, text-muted, accent, accent-text).
- Create .env.example with the variable names from AGENTS.md (no values).
- Create src/lib/supabase/client.ts (browser), server.ts (server components and actions) and admin.ts (service role, server only, never imported by client code).
- Use the generated types in src/types/database.types.ts.

Auth screens (follow docs/screens/auth.md and the PNGs in docs/design/images/)
1. /login: email and password, "Sign in", "Forgot password?" link. No sign-up link.
2. /forgot-password: email field and "Send reset link".
3. /accept-invite/[token]: look up the invite with the admin client, reject it if expired or already used, show the email read-only, ask for a password (8+ characters), create the user with the admin client, mark the invite accepted, sign them in, and redirect to /my-studies.
4. Middleware: every route except /login, /forgot-password and /accept-invite/* requires a signed-in user. Redirect coach to /dashboard and student to /my-studies after sign-in. Students must not be able to open coach routes, and the coach must not be locked out of student routes.
5. Demo buttons: only when NEXT_PUBLIC_DEMO_MODE is "true", show an "or" divider and two secondary buttons, "Try as coach" and "Try as student". Each calls a server action that signs in with the DEMO_* env vars. Also show the demo banner from docs/screens/states.md on every screen when demo mode is on, with a "Switch role" link.

Rules
- Server Components by default; Client Components only where needed.
- Never expose SUPABASE_SERVICE_ROLE_KEY or the DEMO_* passwords to the browser.
- Real <label> and <button>, visible focus, 44px touch targets.

When done
- Tell me which files you created and how to test each flow (including a student trying to open a coach route).
- Do not start step 2.
```
