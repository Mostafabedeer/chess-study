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
- **The student's notification** uses Realtime **Postgres Changes** on `live_sessions` filtered by the student's id, plus a query on every page load.

### Channel events

Every `state` message is a COMPLETE snapshot of what the student should see (not a change since the last message). The position is the truth; everything else is derived or for display.

| Event           | From    | Payload                                      |
| --------------- | ------- | -------------------------------------------- |
| `state`         | coach   | see below                                    |
| `request_state` | student | none; the coach answers with a fresh `state` |
| `ended`         | coach   | `reason`                                     |

`state` payload (v2):

- `v`: 2, `epoch`: a random id the coach creates each time the session page connects, `seq`: increasing number inside the epoch, `sentAt`: time in ms.
- `chapterId`: the chapter being shown.
- **`fen`: the AUTHORITATIVE position. The student's board is set from this and nothing else.**
- `lastMove`: `{ from, to, san }` or null.
- `startFen` and `moves`: the stable move sequence (SAN) from `startFen` to `fen`, including free moves the coach played outside the chapter. For display of the move list only.
- `anchor`: `{ path }` where this position sits in the chapter's move tree, or null when the coach is on a free line. Used only for highlighting and navigating the chapter; the board never depends on it.
- `orientation`, `shapes` (arrows and circles with color), `badge` (square and symbol, or null), `sharing`.

Rules for the student: accept a message if its epoch is new, or if it has the same epoch and a higher `seq`. Always set the board from `fen`. If `anchor` resolves in the student's copy of the chapter, ring that move; otherwise show `moves` as "Coach's line". Never reject a `state` because the move list or the path cannot be matched.

Rules for the coach: send a full `state` on every change (position changes are never throttled; only arrow and circle drawing is throttled, and the last message is always sent), resend the current state every 5 seconds as a heartbeat while sharing, answer `request_state` immediately, and save snapshots to the database in order (one save at a time, always the latest state).

## Screens (see `docs/screens/live-session.md`)

Student live invitation banner, student live session (desktop and phone), coach session mode with the connection chip, sharing switch and End session.
