# Security and RLS verification

## Code review performed

Reviewed every Server Action in:

- `src/lib/auth/actions.ts`
- `src/lib/data/comment-actions.ts`
- `src/lib/data/game-actions.ts`
- `src/lib/data/session-actions.ts`
- `src/lib/data/settings-actions.ts`
- `src/lib/data/student-actions.ts`
- `src/lib/data/study-actions.ts`

Also reviewed `app/(coach)/games/[id]/pgn/route.ts`, the coach/student
authorization helpers, and the Supabase client factories.

The actions use cookie-authenticated Supabase clients and validate role before
performing role-specific work. Resource ownership is derived from the signed-in
user or checked against that user's rows; profile updates do not accept `role`
or `is_demo`. The admin client is marked `server-only` and is used by invite
acceptance only. No secret-key references were found in browser components or
student routes, `.env.local` is ignored, and student study pages do not import or
load engine code.

Fixes made during the review:

- Student comments and coach replies now return validation errors for bodies
  over 2,000 characters instead of ignoring the validation result.
- Demo destructive-action guards now consider both the deployment flag and the
  signed-in profile's `is_demo` value.
- Assignment actions reject non-boolean `assign` values at runtime.
- Invite acceptance validates token and password lengths and confirms that the
  invitation was actually marked accepted.
- Forgot-password and sign-out actions now surface Supabase failures rather
  than returning success-shaped results or redirecting as if the operation
  succeeded.

## Important schema limitation

This checkout has generated database types but does not contain
`supabase/migrations/` or another checked-in source for its RLS policies.
Therefore, the policy definitions themselves could not be verified here. The
permissions below are the intended contract inferred from the application and
product decisions; treat the SQL checks as required verification once the
numbered migrations are restored. Do not run write tests against production.

## Expected access matrix

| Table | Coach | Student |
| --- | --- | --- |
| `profiles` | Read own profile and student identity fields needed for management; update own name/FIDE ID only | Read/update own profile fields; cannot change role, demo status, or another profile |
| `categories` | Read and manage categories | Read only |
| `studies` | Read and manage own studies | Read only studies assigned to that student |
| `chapters` | Read and manage chapters in own studies | Read chapters only for assigned studies |
| `assignments` | Read and manage assignments for own studies | Read own assignments; last-viewed state changes only through the trusted viewing flow |
| `comments` | Read comments on own studies and add one coach reply to a student root comment | Read/write own comment threads and coach replies in assigned studies; never another student's threads |
| `games` | Read and manage own games; student-origin rows only where the product permits | No games database access in the current UI |
| `invites` | Read/manage invitations created by that coach | No direct access; accepting an invitation uses the server-only admin flow |
| `session_notes` | Read/write notes owned by the coach and scoped to their studies/assigned student | No access |

## Manual app checks

Create one coach account and two student accounts, Student A and Student B.

1. As coach, create a study with a chapter and assign it to Student A only.
2. As Student A, verify the study and chapter are visible, open the chapter, and
   add a comment to a move. Verify that only that student's comment thread and
   the coach's reply are visible.
3. As Student B, verify the unassigned study is absent and direct navigation to
   its chapter does not reveal it. Verify Student A's comment and replies are
   not visible and cannot be replied to.
4. As coach, verify the assigned study and Student A's comment are visible,
   reply once, and verify a second reply is rejected.
5. As coach, create a private session note for Student A. Verify Student A,
   Student B, and another coach session do not show that note.
6. As Student A and Student B, verify `/games`, `/students`, `/comments`, coach
   session routes, and other coach-only actions are inaccessible.
7. As coach, verify another coach's studies, games, comments, assignments,
   invites, and session notes cannot be read or changed.
8. Verify a student cannot change `role` or `is_demo` through `/settings` or a
   direct request. Verify the email is read-only and the student has no FIDE ID
   field.
9. Verify an invite can be accepted once, only before expiry, and that the email
   used for the created account matches the stored invitation.

## SQL Editor probes

Use a non-production project. Replace each placeholder with the UUID of the
matching authenticated account and an existing test record. Run each role
session separately. SQL Editor runs with elevated privileges by default; set
the role and JWT claims inside the transaction so RLS policies using `auth.uid()`
are exercised.

```sql
begin;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"<COACH_UUID>","role":"authenticated"}',
  true
);

select id, role, is_demo from public.profiles;
select id, owner_id from public.studies;
select id, study_id from public.chapters;
select study_id, student_id from public.assignments;
select id, chapter_id, author_id, parent_id from public.comments;
select id, owner_id, student_id from public.games;
select id, invited_by, accepted_at from public.invites;
select id, coach_id, student_id, study_id from public.session_notes;
select id, name, position from public.categories;

-- A coach should only be able to update their own study.
update public.studies
set title = title
where id = '<COACH_OWN_STUDY_UUID>'
returning id;

rollback;
```

Repeat the probe with `"<STUDENT_A_UUID>"` and `"<STUDENT_B_UUID>"` in the
claims. Student A should see the assigned study, its chapters and own comment
thread; Student B should not see those records. Both should see no coach-only
games, invitations, or session notes. Any row returned by a write attempt must
be checked against the access matrix above; the transaction rollback prevents
the probe from persisting test changes.

For profile escalation, run separately as each student and verify that no row
is updated. Roll back even if the statement returns a policy error:

```sql
begin;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"<STUDENT_UUID>","role":"authenticated"}',
  true
);
update public.profiles
set role = 'coach', is_demo = true
where id = '<STUDENT_UUID>'
returning id;
rollback;
```

Use the application for write-path checks involving comments, invitations,
study sharing, PGN imports, and session notes; those operations also enforce
validation and relationship rules beyond row visibility.
