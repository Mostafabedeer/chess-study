# Prompt 9: settings, states and polish

Run this only after prompt 8 works (the games database works).
Before you run it, fill in `docs/design/changes.md` with the screens you changed on purpose, and add the new design-changes rule from AGENTS.md (replace your AGENTS.md with the one in the zip).

```
Read AGENTS.md first (especially the "Design changes" rule), then docs/design/changes.md,
docs/product/decisions.md, docs/design/tokens.md, docs/screens/coach-home.md, docs/screens/states.md,
docs/screens/auth.md and docs/design/images/README.md.

IMPORTANT: I changed some layouts on purpose after the PNGs were made. For every screen that
already exists in the code, the CURRENT CODE is the truth. Do not restyle, re-layout or restore any
existing screen to match a PNG. Only add what this prompt asks for. If a difference between the code
and a PNG could be a mistake, list it in your final message and ask me; do not change it.

Do build step 8 from docs/product/roadmap.md: settings, empty states, loading and error states, plus
an accessibility, security and documentation pass. Do NOT build the demo mode yet (that is the next
prompt).

1. Settings: /settings for both roles
   - Coach: name, FIDE ID, email (read-only), a "Change password" section (new password 8+ characters
     and confirmation), "Save changes" and "Sign out". Match settings.png, but keep the existing
     look of the app.
   - Student: the same page without the FIDE ID. Allow students to open /settings (update the route
     protection) and link it from the student top bar.
   - Server Actions with the normal server client. Updating the profile must never change role or
     is_demo (RLS already prevents it; also do not send those fields). Password change uses Supabase
     Auth and shows a clear success or error message. In demo mode hide the password section.

2. About and licenses: /about (visible to signed-in users, linked from the settings page and the
   footer)
   - Credits and licenses: Lichess chessground and the cburnett pieces (Colin M.L. Burnett, GPL),
     Stockfish (GPL), chess.js (BSD), Supabase, Next.js. Link to the project's source repository (use a
     placeholder URL in a constant I can edit).

3. States audit
   - For every page, check there is: a loading state (loading.tsx with skeletons), an error boundary
     (error.tsx with a "Try again" button), an empty state where lists can be empty, and a styled 404
     page (not-found.tsx) and a global error page. Add the missing ones in the existing visual style.
   - Failed Server Actions must show a visible, accessible message (a status region with role="status"
     or role="alert"). If a small toast component helps, build it yourself; do not add a package without
     asking me.

4. Accessibility pass (do not change the visual design)
   - Every input has a label, every icon-only button has an aria-label, visible focus rings, dialogs
     trap focus and close on Escape, headings are in order, and text contrast is 4.5:1 or more. Fix what
     you find with the smallest visual change possible, and list each fix.

5. Responsive pass
   - Check every screen at 360, 768, 1024 and 1440 px wide. Fix overflow, overlapping and unreachable
     buttons. Student screens must work on phone and desktop; the editor and session mode must stay
     usable at tablet width.

6. Security review (write docs/product/security-checklist.md)
   - Read every Server Action and route handler and check: it checks the signed-in user and role, it
     never trusts ids or owner ids from the client, it validates input, and it uses the admin client
     only where documented (accept-invite). Fix problems you find and list them.
   - In the checklist file, add the manual RLS tests I should run with two student accounts and a coach
     account (what each can read and write in every table), as steps I can follow in the app and as SQL
     snippets for the Supabase SQL editor.
   - Confirm that no secret key is in client code, that .env.local is in .gitignore and that student
     pages never load the engine files.

7. Documentation
   - Write README.md for the repo: what the app is, the stack, how to run it locally, the environment
     variables (from AGENTS.md), how to run the migrations, how the docs and prompts folders are
     organized, and how the demo mode works (short). Add a LICENSE file with GPL-3.0 only after
     asking me to confirm the license.

Rules
- No new packages without asking. Keep files small. Do not change the database schema in this step
  unless you find a real bug; if you do, write a new numbered migration and tell me.

When done
- List the files you created and changed, every fix from the accessibility, responsive and security
  passes, and the design differences you found but did not touch.
- Run `next build` and `lint` and tell me the result and the size of each route.
- Do not start demo mode.
```
