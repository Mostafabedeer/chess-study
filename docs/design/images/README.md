# Design images (docs/design/images)

One PNG per screen, exported from the redesign canvas ("Chess Study App: Redesign"). Save each file here with exactly the name in the table; the docs and prompts use these names.

How to export: open the canvas, select a screen, and export it as PNG. Use the CANVAS TITLE below to find it. The first four boards on the canvas ("Sample 1" to "Sample 3" and the phone list) are the early samples: only "Student: my studies (phone)" is a final screen; skip the "Sample" ones.

**Roles:** coach screens are `coach`; screens starting with "Student:" are for students; sign in, forgot password, settings, about, the states and the 404 page are shared. The accept-invite screen is a student screen. Do not guess the role from an image: use this table or the specs in `docs/screens/`.

| Canvas title                               | File name                      | Route                              |
| ------------------------------------------ | ------------------------------ | ---------------------------------- |
| Sign in                                    | `login.png`                    | /login                             |
| Forgot password                            | `forgot-password.png`          | /forgot-password                   |
| Student: accept invite                     | `student-accept-invite.png`    | /accept-invite/[token]             |
| Coach: dashboard                           | `dashboard.png`                | /dashboard                         |
| Coach: studies                             | `studies.png`                  | /studies                           |
| Coach: studies (empty)                     | `studies-empty.png`            | /studies (no studies)              |
| Dialog: new study                          | `new-study.png`                | dialog on /studies                 |
| Dialog: manage categories                  | `manage-categories.png`        | dialog on /studies                 |
| Dialog: share study                        | `share-study.png`              | dialog on /studies/[id]            |
| Dialog: invite student                     | `invite-student.png`           | dialog on /students                |
| Coach: study page (chapters)               | `study-page.png`               | /studies/[id]                      |
| Coach: study editor                        | `study-editor.png`             | /studies/[id]/edit                 |
| Coach: study editor, engine on             | `study-editor-engine-on.png`   | /studies/[id]/edit                 |
| Coach: session mode                        | `session-mode.png`             | /session/[studyId]                 |
| Coach: game session                        | `session-game.png`             | /session/game/[gameId]             |
| Coach: games database                      | `games.png`                    | /games                             |
| Coach: games (empty)                       | `game-empty.png`               | /games (no games)                  |
| Dialog: import PGN                         | `import-pgn.png`               | dialog on /games and /studies/[id] |
| Coach: game detail                         | `game-detail.png`              | /games/[id]                        |
| Coach: students                            | `students.png`                 | /students                          |
| Coach: comments                            | `comments.png`                 | /comments                          |
| Settings                                   | `settings.png`                 | /settings                          |
| About and licenses                         | `about.png`                    | /about                             |
| Student: my studies (desktop)              | `my-studies-desktop.png`       | /my-studies                        |
| Student: my studies (phone)                | `my-studies-phone.png`         | /my-studies                        |
| Student: my studies (empty, phone)         | `my-studies-empty.png`         | /my-studies (no studies)           |
| Student: chapters of a study               | `student-chapters-desktop.png` | /my-studies/[id]/chapters          |
| Student: chapters (phone)                  | `student-chapters-phone.png`   | /my-studies/[id]/chapters          |
| Student: study viewer (desktop)            | `student-viewer-desktop.png`   | /my-studies/[id]                   |
| Student: study viewer (phone)              | `student-viewer-phone.png`     | /my-studies/[id]                   |
| Student: live session invitation           | student-live-banner.png        | banner on every student page       |
| Student: live session                      | student-live.png               | /live/[sessionId]                  |
| Student: live session (phone)              | student-live-phone.png         | /live/[sessionId]                  |
| Coach: live session mode                   | coach-session-live.png         | /session/[studyId]?live=...        |
| Student: live session (can move and draw)  | student-live-control.png       | /live/[sessionId]                  |
| Coach: live session (student asks to move) | coach-session-live-request.png | /session/[studyId]?live=...        |
| Dialog: teach a game live                  | teach-game-live.png            | dialog on /games and /games/[id]   |
| Coach: homework                            | homework.png                   | /homework                          |
| Coach: new homework                        | homework-new.png               | /homework/new                      |
| Coach: homework progress                   | homework-progress.png          | /homework/[id]                     |
| Coach: exercise library                    | exercises.png                  | /exercises                         |
| Coach: exercise editor                     | exercise-editor.png            | /exercises/new                     |
| Student: homework                          | student-homework.png           | /homework (student)                |
| Student: exercise (wrong answer)           | exercise-wrong.png             | /homework/[id]/play                |
| Student: exercise (correct)                | exercise-correct.png           | /homework/[id]/play                |
| Student: exercise (phone)                  | exercise-phone.png             | /homework/[id]/play                |
| Student: homework result                   | homework-result.png            | /homework/[id]/results             |
| Coach: board editor                        | board-editor.png               | /board-editor                      |
| Dialog: add position as chapter            | board-editor-chapter.png       | dialog on /board-editor            |
| States: loading and error                  | `states-loading-error.png`     | loading and error states           |
| Not found (404)                            | `not-found.png`                | 404 page                           |

Notes

- Two sizes exist for student screens (desktop and phone). Coach screens are desktop first.
- The pieces drawn in the images are placeholders; the real app uses the merida set. Arrows, circles and move annotations in the images only show where they appear; their behavior is in `docs/design/changes.md`.
