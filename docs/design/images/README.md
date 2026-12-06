# Design images (docs/design/images)

One PNG per screen. Save each file in this folder with exactly the name in the table; the links in `docs/screens/*.md` use these names.

**Which role is a screen for?** Do not guess from the image or its file name alone. Use this table or the spec file: every spec file groups screens by role (`coach-*.md` = coach, `student.md` = student, `auth.md` = everyone except the accept-invite screen, which is a student screen). For example `studies.png` is the coach's studies list; the student's list is `my-studies-*.png`.

| Image                        | Role     | Screen                    | Route                              | Spec file (`../../screens/`) |
| ---------------------------- | -------- | ------------------------- | ---------------------------------- | ---------------------------- |
| `login.png`                  | everyone | Login                     | /login                             | `auth.md`                    |
| `forgot-password.png`        | everyone | Forgot password           | /forgot-password                   | `auth.md`                    |
| `student-accept-invite.png`  | student  | Accept invite             | /accept-invite/[token]             | `auth.md`                    |
| `dashboard.png`              | coach    | Dashboard                 | /dashboard                         | `coach-home.md`              |
| `settings.png`               | coach    | Settings                  | /settings                          | `coach-home.md`              |
| `studies.png`                | coach    | Studies list              | /studies                           | `coach-studies.md`           |
| `new-study.png`              | coach    | New study dialog          | dialog on /studies                 | `coach-studies.md`           |
| `manage-categories.png`      | coach    | Manage categories dialog  | dialog on /studies                 | `coach-studies.md`           |
| `study-editor.png`           | coach    | Study editor              | /studies/[id]/edit                 | `coach-studies.md`           |
| `share-study.png`            | coach    | Share study dialog        | dialog in the editor               | `coach-studies.md`           |
| `session-mode.png`           | coach    | Session mode, engine off  | /session/[studyId]                 | `coach-session.md`           |
| `session-mode-engine-on.png` | coach    | Session mode, engine on   | /session/[studyId]                 | `coach-session.md`           |
| `games.png`                  | coach    | Games database            | /games                             | `coach-games.md`             |
| `game-empty.png`             | coach    | Games database, empty     | /games                             | `coach-games.md`             |
| `import-pgn.png`             | coach    | Import PGN dialog         | dialog on /games and in the editor | `coach-games.md`             |
| `game-detail.png`            | coach    | Game detail               | /games/[id]                        | `coach-games.md`             |
| `students.png`               | coach    | Students                  | /students                          | `coach-students.md`          |
| `invite-student.png`         | coach    | Invite student dialog     | dialog on /students                | `coach-students.md`          |
| `comments.png`               | coach    | Comments inbox            | /comments                          | `coach-students.md`          |
| `my-studies-phone.png`       | student  | My studies, phone         | /my-studies                        | `student.md`                 |
| `my-studies-desktop.png`     | student  | My studies, desktop       | /my-studies                        | `student.md`                 |
| `my-studies-empty.png`       | student  | My studies, empty (phone) | /my-studies                        | `student.md`                 |
| `student-viewer-phone.png`   | student  | Study viewer, phone       | /my-studies/[id]                   | `student.md`                 |
| `student-viewer-desktop.png` | student  | Study viewer, desktop     | /my-studies/[id]                   | `student.md`                 |
| `states-loading-error.png`   | everyone | Loading and error states  | any screen                         | `states.md`                  |

Not exported yet (add the PNG and a link in `coach-studies.md` if you want it): the coach's empty studies screen (`studies-empty.png`).
