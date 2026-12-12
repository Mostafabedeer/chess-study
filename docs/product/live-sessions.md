# Live sessions (coach and student board sync)

Goal: during a lesson the student sees, in real time, the board the coach is showing, and is told when a session starts.

## How it works

1. The coach clicks "Start session" and picks a student (and a study and chapter). This creates a **live session** (a row in `live_sessions`, status `active`).
2. The student is **notified without refreshing**: a banner "Your coach started a live session" with a Join button, a green LIVE pill in the top bar, and the page title shows "(Live)". Optional browser notification if the student allows it.
3. The student joins `/live/[sessionId]`. The board **follows the coach**: position, last move, move annotations badge, arrows and circles, orientation and chapter.
4. The coach can **pause sharing** (to think or use the engine privately) and **end the session**.
5. If either side reloads or loses the connection, they reconnect and get the current state.

## Rules

- The coach leads. The student's board is read-only and follows. The student can tap "Look around by yourself" to explore the chapter alone (the coach sees "student is looking around"), and "Back to coach" to follow again.
- Study sessions only for now. Game sessions (`/session/game/[gameId]`) stay private to the coach, because students cannot read the games table.
- One active session per coach at a time; starting a new one ends the old one. A student can be in one active session at a time.
- Never sent to the student: engine lines or evaluation, the evaluation bar, private session notes, anything the coach has not chosen to show. The engine code and files never load on student routes.
- Arrows and circles the coach draws in a session stay temporary (as built), but are now also shown live to the student.
- The student can send a message to the coach through the existing comments feature ("Ask your coach"), attached to the chapter and move the coach is showing. Comments stay private per student.
- A session with no activity for 3 hours is treated as ended. A coach reload does not end the session; only "End session" does.
- Demo mode: the demo coach and demo student can run a live session between two browser windows. It resets with the nightly reset.

## Technology (Supabase Realtime)

- **State of the session** lives in `public.live_sessions` (who, which study, chapter, status, sharing on or off, and the last state snapshot for late joiners).
- **Live board updates** go through a private Realtime **Broadcast** channel named `session:<session id>`. Access is controlled by RLS policies on `realtime.messages`: only the coach and the student of an active session can join. In Supabase, turn OFF "Allow public access" in Realtime Settings so only private channels exist.
- **Who is connected** uses **Presence** on the same channel (coach online, student online, student detached).
- **The student's notification** uses a private Realtime **Broadcast** on the student's notification topic, with **Postgres Changes** on `live_sessions`, a query on every page load, and a 15-second/focus refresh as recovery paths.

### Channel events

| Event           | From    | Payload                                                                                                                                                                                                                                       |
| --------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `session_started` | coach | `sessionId`; sent on the student's notification topic |
| `state`         | coach   | `seq`, `chapterId`, `path` (the move position in the chapter tree), `fen`, `lastMove`, `orientation`, `shapes` (arrows and circles with color), `badge` (square and symbol), `tempLine` (SAN list when the coach plays free moves), `sharing` |
| `request_state` | student | none; the coach answers with a `state`                                                                                                                                                                                                        |
| `ended`         | coach   | `reason`                                                                                                                                                                                                                                      |

The student ignores out-of-order messages by `seq` and ignores any `state` that is not from the coach.

## Screens (see `docs/screens/live-session.md`)

Student live invitation banner, student live session (desktop and phone), coach session mode with the connection chip, sharing switch and End session.
