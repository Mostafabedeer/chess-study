# Prompt 30: homework, part 2 (coach: create, list, track, review)

Run after prompt 29 works.

```
Read AGENTS.md first, then docs/product/homework.md, docs/screens/homework.md, docs/design/tokens.md,
docs/design/responsive.md, docs/design/changes.md, docs/design/images/README.md and docs/product/routes.md.
Look at docs/design/images/homework.png, homework-new.png and homework-progress.png.

IMPORTANT: do not change the look or behavior of anything that exists. Never touch the board's behavior, drawing
of arrows and circles, the move annotations, live sessions, the engine, comments or any existing route. You only
ADD the homework feature. Use the shared components in src/components/ui/ and the design tokens (docs/design/tokens.md).
The source is private: add no GPL, AGPL or LGPL dependency, and no new package without asking me.

1. Navigation: add the "Homework" link to the coach AppNav (between Students and Comments), with a small count badge
   of submissions that need review. Add a "Homework" card on the coach dashboard: overdue, due soon and needs
   review counts, each linking to /homework with the right tab.
2. `/homework` as in homework.png: tabs Active, Needs review, Past (a homework is Past when every student is
   completed or reviewed, or it is archived); rows with title, counts, "N of N students done" bar, status pill
   (overdue when some student is past due and not completed, on track, not started); New homework button;
   empty, loading and error states.
3. `/homework/new` (and edit) as in homework-new.png: title, instructions, due date and time (use the coach's
   time zone, store UTC), items list with drag handles and remove, "Add exercises" (a dialog listing the library
   with search and checkboxes) and "Add chapter" (a dialog listing the coach's studies and chapters), students with
   checkboxes (only the coach's students), a Summary card with counts and an estimated time (1 minute per
   exercise, 3 per chapter), "Assign homework" and "Save as draft". Server Action creates the homework, items and
   assignees in one transaction and checks that every exercise and chapter belongs to the coach and every student
   is the coach's student. Editing after assigning keeps existing attempts and warns before removing an item that
   has attempts.
4. `/homework/[id]` as in homework-progress.png: title, due pill, counts, Edit, "Send reminder to all" (for now it
   records a reminder timestamp and shows a toast; the actual email arrives with the notifications feature), the
   insight card (the exercise with the lowest first-try rate when it is clearly lower than the others and at least
   3 students attempted), the students table (status, progress, score, time, last activity, Review or Remind), and
   the per-exercise first-try tiles.
5. `/homework/[id]/students/[studentId]`: that student's attempts per exercise (tries, wrong moves, hints, time,
   solved or gave up, with the moves played shown on a small board), a feedback textarea and "Mark as reviewed"
   (writes coach_feedback, reviewed_at and sets status reviewed through a Server Action; students are notified by
   the badge).
6. Statistics helpers (plain TypeScript with tests): score, first-try rate, overdue and completed-late logic,
   hardest exercise.
7. Demo mode and security as in the other coach screens.

When done
- List the files you created and changed.
- Give me a checklist: create a homework with 3 exercises and 1 chapter for 2 students, see it in Active, open the
  progress page (all not started), then use the student side after prompt 31 to complete part of it and check
  progress, score, overdue (change the due date to the past), the insight, Review with feedback, Past tab, editing
  a homework that already has attempts, and a second coach cannot see this homework.
```
