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

## Migration RLS review

Reviewed all migrations in `supabase/migrations/` (`0001_init.sql` through
`0009_games_search.sql`) in order, accounting for policies replaced by later
migrations. This is a static review of the checked-in SQL; it does not confirm
that these migrations have been applied to any particular Supabase project.
Do not run write tests against production.

The following gaps need to be resolved or explicitly accepted before treating
the intended access matrix below as verified:

- **Profile updates may fail; demo status is not protected.** In `0001`,
  `profiles_update_own` queries `public.profiles` from a policy on
  `public.profiles`, which can trigger PostgreSQL's infinite-RLS-recursion
  error on updates. The check also protects `role` only, not `is_demo` added in
  `0002`; once the recursive check is made usable, an authenticated user could
  change their own demo flag. In a demo deployment, setting it to false would
  remove the restrictive demo policies. Verify ordinary name/FIDE ID edits,
  and that neither protected field can be changed; use a non-recursive trusted
  check and prevent client updates to both fields.
- **Assignments can grant access to non-students.** The `assignments_coach`
  policy in `0001` checks that the coach owns the study, but does not check that
  `student_id` belongs to a student. The `set_study_assignments` function in
  `0004` does check the role, but direct table writes bypass that function.
  Since student study/chapter reads are based on assignment without checking
  the profile role, an owner coach can assign another coach and grant that
  account read access. Enforce the student-role condition in the database policy
  or a database-only write path, and keep the student-role condition on reads.
- **Comment threads remain readable after access is revoked.** The final
  `comments_read` policy from `0007` uses `is_student_comment_thread` but does
  not require a current assignment to the chapter's study. A student can still
  query their old comment and coach replies after the study is unassigned, even
  though the study and chapter policies hide those rows. The original
  author-only delete policy also lets the former student delete their comment,
  cascading to its replies. Include current assignment in student read/write
  conditions if access should end on unassignment.
- **Comment writes do not enforce the documented one-reply thread shape.** The
  final insert policy (`0006`) lets a coach use any comment in an owned
  chapter as `parent_id`, including a coach comment or an existing reply, and
  does not prevent multiple replies to one student comment. It also lets a
  student reply to comments in their own thread, including a coach reply. The
  existing index on `(chapter_id, parent_id)` is not unique. This is broader
  than the checklist contract of one coach reply to a student root comment;
  direct authenticated writes can bypass any restriction implemented only in
  an app action. Enforce the allowed parent/author relationship and decide how
  to enforce the one-reply rule at the database boundary.
- **Demo delete restrictions are incomplete.** `0002` adds restrictive delete
  policies for studies, chapters, games, categories, and assignments, but not
  `invites` or `comments`. The existing coach-all invite policy and
  author-only comment delete policy therefore still permit demo users to
  delete their own invites/comments through direct authenticated requests; a
  student's root-comment deletion also cascades to its replies. Add database
  restrictions if demo users must be unable to perform any destructive action,
  as the demo guidance requires.
- **Session-note student scope is not checked.** The `session_notes` policy in
  `0008` verifies the coach and study ownership but does not validate
  `student_id`. It allows a coach to associate a note with a non-student or a
  student not assigned to that study. The row remains visible only to its
  owning coach, but this does not meet the checklist's assigned-student scope;
  validate the profile role and assignment when `student_id` is non-null.
- **Last-viewed state can be spoofed through the exposed RPC.** The
  `SECURITY DEFINER` `mark_study_viewed` function from `0001` has no explicit
  execute revoke and updates any assignment belonging to the caller based only
  on the supplied study ID. An authenticated student can call it directly
  without proving that the study/chapter was actually opened, changing the
  coach-visible timestamp. Confirm that this is an accepted trust boundary or
  route it through a guarded viewing flow.

## Expected access matrix

This is the intended contract, not a claim that the current policies satisfy
it; see the migration review findings above.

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
8. Verify the email is read-only and the student has no FIDE ID field.
9. Verify an invite can be accepted once, only before expiry, and that the email
   used for the created account matches the stored invitation.
10. Verify a student can update permitted profile fields, but cannot update
    `role` or `is_demo`; confirm profile updates do not fail with an RLS
    recursion error.
11. As the owner coach, try assigning a coach account to a study with a direct
    authenticated database write. It must be rejected; then verify the assigned
    student can read the study and chapter.
12. After a student's assignment is removed, query `comments` directly as that
    student and verify neither their former comments nor coach replies remain
    visible; also verify the student cannot delete a former comment if
    unassignment is intended to end all access.
13. Try a second coach reply to one student root comment, a coach reply to a
    coach comment/reply, and a student reply to a coach reply. Confirm each
    disallowed thread shape is rejected by the database, not only the UI.
14. In demo mode, try deleting an invite and an authored comment as the demo
    coach, and a root comment as the demo student. Each destructive write
    should be rejected if demo users are intended to have no delete capability.
15. Try creating a session note scoped to a non-student or to a student not
    assigned to that study. Confirm it is rejected when a student scope is
    supplied.
16. Call `mark_study_viewed` directly for an assigned study without opening it;
    verify the intended timestamp trust boundary.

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
