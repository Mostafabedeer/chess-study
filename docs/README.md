# Docs index

```
docs/
  README.md                this file
  product/
    decisions.md           product decisions (read before building anything)
    roadmap.md             build order
    demo-mode.md           public demo (second deployment, fake data)
    security-checklist.md  authorization and manual RLS verification
  screens/
    README.md              index of screens and routes
    auth.md  coach-home.md  coach-studies.md  coach-session.md
    coach-games.md  coach-students.md  student.md  about.md  states.md
  design/
    tokens.md              colors, type, spacing, board and pieces
    images/                one PNG per screen (names listed in images/README.md)
  prompts/                 numbered implementation prompts (01-09)
```

Database types: `../src/types/database.types.ts`. Supabase migrations are not present in this checkout; restore them before confirming the deployed schema or row-level security policies. Demo data: `../supabase/demo/demo_seed.sql` (demo project only).
