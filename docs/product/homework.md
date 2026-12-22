# Homework and exercises

Goal: the coach assigns work between lessons and sees who did it; the student practices with exercises that check the answer instantly.

## Concepts

- **Exercise:** a starting position (FEN), the side to move, a question text, one or more correct lines, an optional hint, an explanation shown after solving, tags and a difficulty (1 to 5). Owned by the coach and reusable in any homework.
- **Homework:** a title, instructions, a due date and time, a list of **items** (exercises, and study chapters to review) and the students who receive it.
- **Attempt:** what a student did on one exercise: moves played, wrong moves, hints used, time, solved or gave up.
- **Result:** per student and homework: status, progress, score, time, tries, hints.

## Creating exercises (coach)

- **From scratch:** set up a position with the board editor (place the pieces, paste a FEN, or take it from a study position), then record the solution by playing the moves on the board: the moves of the side to move are what the student must find; the other side's replies are played automatically. Add alternative correct lines. Optional switch: also accept any move that gives checkmate.
- **From a study:** a button "Make exercise from this position" in the study editor copies the position (and the next moves of the chapter as a first solution line, if any).
- **Later:** from the mistakes found in a student's game.
- A "Test it" button lets the coach solve the exercise as a student would.

## Assigning homework (coach)

Pick a title, write instructions, set the due date, add items (exercises from the library and chapters to review, in an order the coach can change), choose the students, and assign. Students are notified immediately and reminded the day before the due date (reminders arrive with the notifications feature; until then a badge on the Homework link and a card on the student's start page).

## Student experience

- A **Homework** page lists assignments: due soon, new, completed.
- The **exercise runner** shows the board, the question and progress dots. A move is checked at once: correct (the opponent's reply is played if there is one, then the next step or the end), or "Not quite, try again". Unlimited tries. A **Hint** button reveals the hint and counts it. **Show solution** unlocks after 3 wrong tries and counts as "gave up". When solved, the explanation appears and "Next exercise".
- Chapters to review are opened in the normal viewer and marked reviewed when the student reaches the last move or presses "Mark as reviewed".
- A **result page** at the end: score, time, tries, hints, each exercise with its tries, and the coach's feedback once reviewed. The student can ask the coach about an exercise (the existing comments feature).

## Rules

- **Students never receive the solution** until they solved the exercise or gave up. The answer is checked inside the database (a function), not in the browser. The solution, hint and explanation live in a table students cannot read.
- Score = exercises solved divided by all exercises, shown as a percentage. "Solved first try" is shown separately for the coach.
- Status: `assigned` (not started), `in_progress` (first move made), `completed` (all items done: exercises solved or given up, chapters reviewed), `reviewed` (the coach added feedback or marked it reviewed). **Overdue** is shown when the due time has passed and it is not completed; a completed-late one is marked as such.
- The coach sees: who is done, progress, score, time, last activity; for each exercise the share of students who solved it first try; an insight when one exercise was clearly the hardest; a Remind button; a Review button for each student's attempts with a feedback box.
- One coach only sees their own exercises, homework and results. A student only sees homework assigned to them.
- Demo mode: the demo coach can create and assign; everything resets nightly.

## Data (tables) and access

| Table                       | Purpose                                                                                           | Access                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `exercises`                 | position, question, tags, difficulty, source                                                      | the coach (owner) reads and writes; a student reads only exercises inside a homework assigned to them                          |
| `exercise_solutions`        | correct lines, hint, explanation, accept-checkmate flag                                           | coach only; students never read it directly                                                                                    |
| `homeworks`                 | title, instructions, due, archived                                                                | the coach; a student reads those assigned to them                                                                              |
| `homework_items`            | ordered exercises and chapters of a homework                                                      | like homeworks                                                                                                                 |
| `homework_assignees`        | one row per student: status, started, completed, reviewed, coach feedback                         | the coach writes; a student reads their own row                                                                                |
| `exercise_attempts`         | one row per student per exercise attempt: played moves, wrong count, hints, time, solved, gave up | the coach reads attempts of their students; a student reads their own; nobody writes directly (written by the functions below) |
| `homework_chapter_progress` | which chapters a student reviewed                                                                 | written by a function                                                                                                          |

Solution lines format: a JSON array of lines; each line is a list of moves in UCI (for example `["d1d8"]` or `["d1d8","g8f8","d8h8"]`), starting with the move the student must find, then the automatic reply, then the student's next move, and so on.

Functions (security definer, they check that the caller is the assigned student): `submit_exercise_move(homework, item, move)` returns correct or wrong, the automatic reply, whether solved, and the explanation when solved; `request_exercise_hint(homework, item)`; `give_up_exercise(homework, item)` (only after 3 wrong tries) returns the solution and the explanation; `mark_chapter_reviewed(homework, item)`; `finish_homework(homework)` (sets completed when every item is done). Status changes happen only in these functions.
