# Prompt 5: students, sharing and the student screens

Run this only after prompt 4 works (the editor saves and reloads correctly).
Add `NEXT_PUBLIC_SITE_URL` to `.env.local` (for example http://localhost:3000) before you run it.

```
Read AGENTS.md first, then docs/product/decisions.md, docs/design/tokens.md,
docs/screens/coach-students.md, docs/screens/coach-studies.md (share study section),
docs/screens/student.md, docs/design/images/README.md, and supabase/migrations/.
Look at these PNGs in docs/design/images/: students.png, invite-student.png, share-study.png,
my-studies-phone.png, my-studies-desktop.png, my-studies-empty.png, student-viewer-phone.png,
student-viewer-desktop.png.

Do build step 4 from docs/product/roadmap.md: inviting students, sharing and assigning studies, the
student "My studies" list and the student study viewer with "last viewed". Do NOT build comments,
the dashboard, session mode, the engine or the games database yet.

Coach: /students
- Left list: students (profiles with role student) and pending invites (shown as "Invited"), plus
  "+ Invite student". Right panel "{student}: assigned studies": every study with its category, "last
  viewed 2 days ago" or "not opened yet" (from assignments.last_viewed_at), and an Assign / Assigned
  button that inserts or deletes the assignment. Match students.png. Empty state when there are no
  students yet.
- Invite student dialog (invite-student.png): email (required), name (optional). A Server Action creates
  the invites row (invited_by is the signed-in coach, set on the server). Then show the invite link
  `${NEXT_PUBLIC_SITE_URL}/accept-invite/${token}` with a Copy button, always. Sending the email is
  optional: if RESEND_API_KEY is set, also send the invite by email with Resend (ask me before
  adding the package; if it is not set, show a hint "Email is not configured, copy the link and send it
  yourself"). Pending invites can be re-copied or revoked (delete). Reject a duplicate pending invite
  for the same email and an email that already has an account.

Coach: Share with students (study editor)
- Enable the "Share with students" button. The dialog (share-study.png): search box, "Select all
  students", a checkbox list of students (already assigned are ticked), and a "Share with N
  students" button that applies the difference (insert new assignments, delete removed ones) in one
  Server Action. The "Notify students by email" checkbox only works when email is configured
  (otherwise disabled with the same hint). Study cards on /studies now show the real student count.

Student routes (responsive: phone and desktop layouts, switch at about 1024px)
- A student layout: top bar with "ChessStudy", "My studies", a "Student" label and a Sign out button.
  Students never see coach navigation.
- /my-studies (my-studies-phone.png and my-studies-desktop.png): title, category chips (filter with a
  ?category= search param, only categories the student has studies in), cards with category,
  title, "N chapters", updated time, and "Last viewed 2 days ago" or "New". Empty state as in
  my-studies-empty.png.
- /my-studies/[id] (student-viewer-phone.png and student-viewer-desktop.png): header with study and
  chapter titles; desktop has a chapter list on the left, the board in the middle and the right panel
  with the move list and the coach's comment for the current move; phone stacks the board, big Prev and
  Next buttons, the comment and the move list, with a chapter switcher. Use the read-only PgnViewer, so
  arrows, highlights, symbols and comments from the coach show. No editing controls, no engine. Show
  the ask-your-coach box disabled with "Coming soon".
- When a student opens a study call the existing database function mark_study_viewed(study_id)
  through supabase.rpc on the server (once per page load, not on every move).
- If a student opens a study that is not assigned to them, show a plain "Study not found" page (RLS
  returns nothing; do not reveal that it exists).

Data and security
- Server Components for reading and Server Actions for writing, with the normal server Supabase client so
  RLS applies. Use the admin client only to create the user in accept-invite (already built) and nowhere
  else.
- Never trust ids from the client: check on the server that the study belongs to the coach before
  assigning it, and that the students being assigned have role student.
- Students must not be able to open /students, /studies or any coach route (the proxy already checks;
  also check the role in the Server Actions).
- In demo mode hide the "Invite student" button and the Revoke action (the database blocks invites for
  demo users anyway).

Rules
- Small client components for dialogs and the viewer; data access in src/lib/data/.
- Real buttons and labels, visible focus, 44px touch targets on student screens, no new colors beyond
  docs/design/tokens.md. Match the PNGs for layout and spacing.

When done
- List the files you created and changed.
- Give me a checklist to test the whole path: invite a student, copy the link, open it in a private
  window, set a password and land on /my-studies (empty), assign a study as the coach, refresh as the
  student and see it, open it (the coach sees "last viewed" update), try the URL of an unassigned
  study as the student, try /studies as the student, revoke an invite, share one study with two
  students from the editor.
- Do not start comments or the dashboard.
```
