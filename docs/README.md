# Docs index

```
docs/
  README.md                this file
  product/
    decisions.md           product decisions (read before building anything)
    roadmap.md             build order
    demo-mode.md           public demo (second deployment, fake data)
    live-sessions.md       live board sync between coach and student
    homework.md            homework and exercises
  screens/
    README.md              index of screens and routes
    auth.md  coach-home.md  coach-studies.md  coach-session.md
    coach-games.md  coach-students.md  student.md  states.md
  design/
    tokens.md              colors, type, spacing, board and pieces
    images/                one PNG per screen (names listed in images/README.md)
  prompts/
    01-setup-and-auth.md   first prompt to give the AI assistant
```

Database: `../supabase/migrations/` (source of truth: 0001 schema, 0002 demo flag and invite expiry). Demo data: `../supabase/demo/demo_seed.sql` (demo project only). Generated types: `../src/types/database.types.ts`.
