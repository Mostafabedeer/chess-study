# Prompt 31: homework, part 3 (student: list, exercise runner, results)

Run after prompt 30.

```
Read AGENTS.md first, then docs/product/homework.md, docs/screens/homework.md, docs/design/tokens.md,
docs/design/responsive.md, docs/design/changes.md, docs/design/images/README.md and docs/product/routes.md.
Look at docs/design/images/student-homework.png, exercise-wrong.png, exercise-correct.png, exercise-phone.png and
homework-result.png. Re-read the board wrapper in src/lib/board/.

IMPORTANT: do not change the look or behavior of anything that exists. Never touch the board's behavior, drawing
of arrows and circles, the move annotations, live sessions, the engine, comments or any existing route. You only
ADD the homework feature. Use the shared components in src/components/ui/ and the design tokens (docs/design/tokens.md).
The source is private: add no GPL, AGPL or LGPL dependency, and no new package without asking me.

1. Navigation: add "Homework" to the student AppNav with a badge: the number of assignments that are new or due in
   the next 48 hours. A banner on the student's start page for assignments due soon is optional; do not add email
   here.
2. `/homework` (student) as in student-homework.png: "Due soon" highlighted (amber border when due within 48
   hours or overdue), cards with title, items count, due pill, a progress ring (done of total items) and Start or
   Continue; a Completed list with scores. Empty state "No homework right now".
3. Exercise runner `/homework/[id]/play` (the page continues at the first unfinished item; `?item=` selects one):
   - Header breadcrumbs "Homework / {title} / Exercise N of N" and progress dots.
   - The board (existing board component, student moves allowed for the side to move only, legal moves,
     promotion) set from the exercise's start FEN with the correct orientation. NO solution data is ever loaded in
     the browser.
   - On each move call the server action that wraps submit_exercise_move: wrong → the piece snaps back, the banner
     "Not quite. Try again." with the attempt number, the wrong squares briefly marked; correct → show the
     automatic reply (animated), and continue until the line is complete. A solved exercise shows the "Correct!"
     banner with tries and hints, the explanation ("Why it works"), "Ask your coach about this" (opens the existing
     comment box attached to this exercise's position) and "Next exercise".
   - Hint button (request_exercise_hint); "Show solution" unlocks after 3 wrong tries (give_up_exercise), shows the
     solution on the board by playing it, marks the item as gave up and moves on.
   - Chapter items open the normal viewer with a "Mark as reviewed" button; reaching the last move also marks it.
   - Resume where the student left off after a reload. Time is counted while the page is visible.
   - Phone layout as in exercise-phone.png: board full width and sticky, the feedback and buttons under it.
4. Results `/homework/[id]/results` as in homework-result.png: headline, score ring, time, tries, hints, each
   exercise with tick or cross, tries and hints, and the coach feedback once reviewed. Shown automatically after the
   last item (finish_homework). Late completion is shown.
5. Never expose: exercise_solutions, other students' data. Student routes must not load the engine.
6. Student status changes only through the database functions; the app never writes attempts or statuses directly.

When done
- List the files you created and changed.
- Give me a checklist: start a homework, play a wrong move (no solution leaks in the network tab), a hint, three
  wrong tries then the solution, a correct multi-move line with an automatic reply, a chapter item, reload in the
  middle, finish and see the results, see the same data on the coach progress page, try opening another student's
  homework URL (must not work), and use the phone layout.
```
