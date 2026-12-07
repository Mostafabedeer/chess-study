# Screens index

Read the file for the screen you are building. Each screen has a PNG in `../design/images/` (linked in its section) and a description of behavior.

Roles: **coach** (one coach owns all content) and **student**. Student screens are responsive (phone and desktop layouts, each designed); coach editor and session mode are desktop first.

| File | Screens |
| --- | --- |
| `auth.md` | Login, forgot password, accept invite |
| `coach-home.md` | Dashboard, settings |
| `coach-studies.md` | Studies list, new study, manage categories, study editor, share study |
| `coach-session.md` | Session mode (engine off and on) |
| `coach-games.md` | Games database, game detail, game session, import PGN |
| `coach-students.md` | Students, invite student, comments inbox |
| `student.md` | My studies, study viewer |
| `states.md` | Loading, error and empty states, open decisions |
| `about.md` | Shared About page for signed-in users |

## Routes
`/login`, `/forgot-password`, `/accept-invite/[token]`, `/dashboard`, `/studies`, `/studies/[id]`, `/studies/[id]/edit`, `/session/[studyId]?student=[id]`, `/session/game/[gameId]`, `/games`, `/games/[id]`, `/students`, `/comments`, `/settings`, `/about`, `/my-studies`, `/my-studies/[id]/chapters`, `/my-studies/[id]`.
