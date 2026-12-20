# Homework database checks

Run `0019_exercises_rls.sql` in the Supabase SQL Editor after applying
`0019_homework_data_and_exercises.sql` and `0020_hint_does_not_start_homework.sql`
to a non-production project. Before
running it, replace the four UUID placeholders near the top with existing
profile IDs for one coach, two students, and a different coach. The script
creates fixed-ID fixtures inside a transaction, runs assertions as the
`authenticated` role with each user's JWT claims, and rolls everything back.

The assertions cover student solution privacy, assignment checks on RPC calls,
hint counters without assignment status changes, move-triggered progress,
wrong-move accounting and response secrecy, automatic replies, solved
explanations, the three-wrong-move give-up gate, and coach-to-coach isolation.