# Homework and exercise screens

Rules and data: `docs/product/homework.md`. Navigation: the coach top bar gets a **Homework** link (between Students and Comments); the student top bar gets **Homework** with a count of assignments that are new or due soon.

### Coach: homework `/homework`

![Coach: homework](../design/images/homework.png)
Tabs Active, Needs review, Past. Each row: title, "N exercises · N chapters · due date", "N of N students done" with a bar, a status pill (overdue, on track, not started) and a chevron. Button "New homework".

### Coach: new homework `/homework/new`

![Coach: new homework](../design/images/homework-new.png)
Breadcrumbs "Homework / New homework". Left: Details (title, instructions, due date and time), "What to do" (ordered list with drag handles, type pill Exercise or Chapter, remove; buttons Add exercises and Add chapter), "Who gets it" (students with checkboxes). Right: a Summary card (counts, estimated time, due date) with "Assign homework" and "Save as draft".

### Coach: homework progress `/homework/[id]`

![Coach: homework progress](../design/images/homework-progress.png)
Title, due pill, "N exercises · N students", Edit and "Send reminder to all". An insight card when one exercise was the hardest. A table: student, status, progress, score, time, last activity, and Review or Remind. Under it, one tile per exercise with the "solved first try" percentage. `/homework/[id]/students/[studentId]` shows that student's attempts per exercise (tries, hints, wrong moves) and a feedback box with "Mark as reviewed".

### Coach: exercise library `/exercises`

![Coach: exercise library](../design/images/exercises.png)
Search, tag segments, and a grid of cards with a small board, title, tags, "used in N homework" and difficulty. Buttons "New exercise" and "From a study".

### Coach: exercise editor `/exercises/new`, `/exercises/[id]/edit`

![Coach: exercise editor](../design/images/exercise-editor.png)
Toolbar: Paste FEN, From a study position, Flip board. Left: the board (play the moves to record the solution). Right: Details (title, question, tags, difficulty), Solution (lines, "+ Add another correct line", "Also accept any checkmate", Test it), Hint and Explanation, Save and Cancel.

### Student: homework `/homework`

![Student: homework](../design/images/student-homework.png)
"Due soon" highlighted, new ones with a "New" pill, a progress ring (done of total) and a Continue or Start button; a Completed list with scores.

### Student: exercise `/homework/[id]/play`

![Student: exercise, wrong answer](../design/images/exercise-wrong.png)
![Student: exercise, correct](../design/images/exercise-correct.png)
![Student: exercise, phone](../design/images/exercise-phone.png)
Breadcrumbs "Homework / {homework} / Exercise N of N", progress dots, the board (a dropped move stays visible while checking; a wrong move is marked before returning), the question, a feedback banner (Not quite, attempt N / Correct, with tries and hints), Hint and "Show solution (after 3 tries)". If the coach selected a start move, the moves before it play automatically and the student starts from that position. After solving: "Why it works" (explanation), "Ask your coach about this" and "Next exercise". On phones the board is full width, sticky.

### Student: results `/homework/[id]/results`

![Student: homework result](../design/images/homework-result.png)
Headline ("Well done, 5 of 6 solved"), a ring with the score, time, tries, hints, every exercise with a tick or cross and its tries, and the coach's feedback when reviewed.
