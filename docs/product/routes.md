# Routes

Source: the route list printed by the app (owner's Cursor), plus the owner's notes. Roles are inferred from the paths and should be checked. Image names are in `docs/design/images/`.

## Flow changes made by the owner

- **Coach:** `/studies` (list) opens `/studies/[id]` (new chapters page: title, chapter list, Add chapter, Import PGN, Edit details, Delete study, Session mode, Share with students). Opening a chapter goes to `/studies/[id]/edit?chapter=...` (the board editor).
- **Student:** `/my-studies` (list) opens `/my-studies/[id]/chapters` (new chapters page: numbered chapter list). Opening a chapter goes to `/my-studies/[id]?chapter=...` (the board viewer).
- **New:** `/session/game/[gameId]` (session board for a single game), `/about` (credits and licenses).

## Route table

| Route                                                    | Role                     | What it is                              | Image(s)                                                                   |
| -------------------------------------------------------- | ------------------------ | --------------------------------------- | -------------------------------------------------------------------------- |
| `/`                                                      | any                      | Redirects to the right page             | none                                                                       |
| `/login`                                                 | public                   | Sign in                                 | login.png                                                                  |
| `/forgot-password`                                       | public                   | Reset link request                      | forgot-password.png                                                        |
| `/accept-invite/[token]`                                 | public (invited student) | Set a password                          | student-accept-invite.png                                                  |
| `/about`                                                 | signed in                | Credits and licenses                    | none (new)                                                                 |
| `/settings`                                              | coach and student        | Profile and password                    | settings.png                                                               |
| `/dashboard`                                             | coach                    | Home                                    | dashboard.png                                                              |
| `/comments`, `/comments?tab=answered`                    | coach                    | Comments inbox                          | comments.png                                                               |
| `/students?student=...`                                  | coach                    | Students and assigned studies           | students.png; dialog: invite-student.png                                   |
| `/studies?category=...`                                  | coach                    | Studies list                            | studies.png; dialogs: new-study.png, manage-categories.png, import-pgn.png |
| `/studies/[id]`                                          | coach                    | Study page with the chapters list (new) | none (new); dialog: share-study.png                                        |
| `/studies/[id]/edit?chapter=...&ply=...&san=...&fen=...` | coach                    | Board editor                            | study-editor.png; dialog: import-pgn.png                                   |
| `/session/[studyId]?student=...&chapter=...`             | coach                    | Session mode                            | session-mode.png, session-mode-engine-on.png                               |
| `/live/[sessionId]`                                      | student                  | Live session: follows the coach's board | student-live.png, student-live-phone.png                                   |
| `/session/game/[gameId]`                                 | coach                    | Session board for one game (new)        | none (new)                                                                 |
| `/games?q=...&result=...&opening=...&year=...&page=...`  | coach                    | Games database                          | games.png; empty: game-empty.png; dialog: import-pgn.png                   |
| `/games/[id]?action=add-to-study`                        | coach                    | Game detail (add-to-study dialog)       | game-detail.png                                                            |
| `/games/[id]/pgn`                                        | coach                    | PGN download endpoint                   | none                                                                       |
| `/my-studies?category=...`                               | student                  | My studies list                         | my-studies-phone.png, my-studies-desktop.png; empty: my-studies-empty.png  |
| `/my-studies/[id]/chapters`                              | student                  | Chapters list of a study (new)          | none (new)                                                                 |
| `/my-studies/[id]?chapter=...`                           | student                  | Study viewer (board)                    | student-viewer-phone.png, student-viewer-desktop.png                       |
| `/api/cron/reset-demo`                                   | demo only                | Nightly reset endpoint                  | none                                                                       |
| `/dev/board`                                             | coach, dev only          | Board test page                         | none                                                                       |
| loading, error, not found, global error                  | any                      | States                                  | states-loading-error.png (no dedicated 404 image)                          |
