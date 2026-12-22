# Homework database checks

Run `0019_exercises_rls.sql` and `0021_homework_coach.sql` in the Supabase SQL
Editor after applying migrations `0019_homework_data_and_exercises.sql`,
`0020_hint_does_not_start_homework.sql`, `0021_homework_coach_workflows.sql`,
`0022_homework_student_access_and_time.sql`, `0023_homework_rls_recursion.sql`,
`0024_exercise_start_checkpoint.sql`, and `0025_exercise_start_move_preview.sql`
to a non-production project.
Before running the scripts, replace the four UUID placeholders near the top of
each with existing profile IDs for one coach, two students, and a different coach.
The script
creates fixed-ID fixtures inside a transaction, runs assertions as the
`authenticated` role with each user's JWT claims, and rolls everything back.

The assertions cover student solution privacy, assignment checks on RPC calls,
hint counters and restored hints without assignment status changes, visible-time
limits and cumulative time across move submission, assigned chapter access,
wrong-move accounting and response secrecy, automatic replies, solved
explanations, the three-wrong-move give-up gate, and coach-to-coach isolation.
The exercise checks also confirm that only the shared moves before the selected
start move are exposed as a preview, the student solves from that position, and
the remaining solution moves stay private until the exercise is complete.

`0021_homework_coach.sql` checks that only students invited by the coach can be
selected, draft students cannot read draft homework, assignments are saved
atomically, reminders only record timestamps, completed submissions can be
reviewed, and removing attempted items requires confirmation.
The coach workflow checks also verify that completed submissions can be counted
without recursive RLS errors and are no longer counted after review.