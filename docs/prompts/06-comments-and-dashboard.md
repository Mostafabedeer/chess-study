# Prompt 6: comments, replies and the dashboard

Run this only after prompt 5 works (the full invite, assign and student path works).

```
Read AGENTS.md first, then docs/product/decisions.md, docs/design/tokens.md,
docs/screens/coach-students.md (comments section), docs/screens/coach-home.md (dashboard),
docs/screens/student.md, docs/design/images/README.md, and supabase/migrations/.
Look at these PNGs in docs/design/images/: comments.png, dashboard.png, student-viewer-phone.png,
student-viewer-desktop.png.

Do build step 5 from docs/product/roadmap.md: student comments, coach replies and the dashboard.
Do NOT build session mode, the engine or the games database yet.

1. Database: write supabase/migrations/0004_comments_privacy.sql (do not edit earlier migrations)
   IMPORTANT: the current comments_read policy lets any student read every comment on a chapter they
   can see. That would show one student's questions to another. Fix it:
   - Add comments.san (text) and comments.fen (text) so a comment remembers which move and position it
     is about (ply alone is ambiguous when there are variations). Add a check that body has 1 to 2000
     characters, and an index on (chapter_id, parent_id).
   - Replace comments_read: the coach (study owner) reads all comments on their studies; a student reads
     only comments they wrote, and comments whose parent was written by them (the coach's replies).
   - Replace comments_insert: a student may insert only on chapters of studies assigned to them, as
     themselves, and with parent_id either null or pointing to a comment that is in their own thread
     (their own comment or a coach reply to their own comment). The coach may insert on chapters of their
     own studies, with parent_id pointing to any comment on those studies.
   - Keep comments_delete (author only). Tell me to run the migration and regenerate
     src/types/database.types.ts.

2. Student: ask your coach (student viewer, phone and desktop)
   - Enable the "Ask your coach about this move" box. It saves a top-level comment with chapter_id,
     ply, san and fen of the current move. Show this student's thread for the current position (their
     questions and the coach's replies labelled "Coach reply"), newest at the bottom. Max 2000
     characters, trim whitespace, ignore empty messages, and limit a student to 20 comments per hour
     (check on the server and show a friendly message).
   - Students can add a follow-up in their own thread. They never see other students' comments.

3. Coach: /comments (comments.png)
   - Tabs New (top-level comments with no coach reply yet) and Answered. Each item: student name, study
     title and chapter, the move (san) with an "Open in editor" link that opens that chapter at that
     position, the text, and for New a reply box with a "Reply" button. A reply is a comment with
     parent_id set to the original comment, written by the coach. Show the coach's earlier reply under
     Answered items.
   - Empty states: "No new comments".
   - The nav link "Comments" shows a small count badge of New comments (hide when 0).

4. Coach: /dashboard (dashboard.png)
   - Tiles: studies, students, games, new student comments (real counts; games is 0 until the games
     database exists). "Recent student comments": the 5 latest New comments with student, study and
     move, linking to /comments. "Continue editing": the most recently updated study and chapter with an
     "Open editor" button that opens it; "Start a session" button disabled with a "Coming soon" title.
   - Empty state when the coach has no studies yet: link to create the first study.

Data and security
- Server Components for reading and Server Actions for writing, with the normal server Supabase
  client so RLS applies. Never use the admin client here.
- Set author_id from the signed-in user on the server. Check on the server that the chapter belongs to a
  study the user may access and that parent_id belongs to the same chapter.
- Comment text is plain text: render it escaped, never as HTML. Keep line breaks.
- In demo mode, the demo student can send comments (they reset nightly) but nothing is emailed.

Rules
- Small client components; data access in src/lib/data/. Real buttons and labels, visible focus,
  44px touch targets on student screens, no new colors beyond docs/design/tokens.md.

When done
- List the files you created and changed, and remind me to run migration 0004 and regenerate types.
- Give me a checklist to test privacy: with two student accounts (A and B) assigned the same study, A
  asks a question; B must not see it anywhere (UI or by querying the comments table with B's session);
  the coach sees it, replies, and A sees "Coach reply" while B still sees nothing; B cannot insert a
  reply with parent_id pointing at A's comment. Also test the New and Answered tabs, the badge count,
  and the dashboard tiles.
- Do not start session mode or the games database.
```
