# Prompt 21: live sessions, part 1 (database, channel and coach side)

Run this after prompt 20. Before you run it, copy `supabase/migrations/0008_live_sessions.sql` from the zip into your repo (rename it to the next free number if needed).

```
Read AGENTS.md first, then docs/product/live-sessions.md, docs/screens/live-session.md, docs/design/tokens.md,
docs/design/responsive.md, docs/design/changes.md, docs/product/routes.md and the migration
supabase/migrations/0008_live_sessions.sql (or its renamed version). Look at docs/design/images/
coach-session-live.png.

IMPORTANT: do not change behavior or look of anything that exists. Never touch the board component, the
drawing of arrows and circles, the move annotations, the engine logic or any route. You only ADD the
live-session feature around the existing session mode.

Goal: when the coach starts a session with a student, a live session is created and the coach's board state
is broadcast in real time. (The student side is the next prompt.)

1. Database
   - Review the migration with me before running it: check that it matches docs/product/live-sessions.md,
     that nothing conflicts with existing tables and policies, and tell me anything you would change. I will
     run it in Supabase and turn OFF "Allow public access" in Realtime Settings. Then I will regenerate
     src/types/database.types.ts; use those types.

2. Shared live module (src/lib/live/, plain TypeScript, no React, no new packages)
   - Types for the channel events from docs/product/live-sessions.md (state, request_state, ended, presence)
     and a function that builds a state payload from the session mode's current board state (chapter id,
     path in the move tree, fen, last move, orientation, shapes with color, annotation badge, temporary free
     line, sharing flag) with an increasing seq.
   - A channel helper: supabase.channel(`session:${id}`, { config: { private: true } }), call
     `await supabase.realtime.setAuth()` before subscribe, handle subscribe status, reconnection and
     re-tracking of presence. Never use a public channel.
   - Unit tests for the payload builder and the seq logic if the project already has a test runner; if not,
     tell me and do not install one.

3. Server Actions (normal server Supabase client, RLS applies, coach role checked on the server)
   - startLiveSession(studyId, studentId, chapterId): validate that the student has the study assigned, end
     any active session of this coach, insert the row with coach_id from the signed-in user, and return the id.
   - saveLiveState(sessionId, state), setLiveSharing(sessionId, boolean), endLiveSession(sessionId).
   - A query to get the coach's active session (for the Resume banner).

4. Coach side (existing session mode, /session/[studyId]?student=...)
   - The existing "Start session" entry points (study editor dialog, dashboard, student panel) now call
     startLiveSession and open /session/[studyId]?student=...&chapter=...&live=<id>. If the coach already has
     an active session, those entry points offer "Resume session with {student}" instead.
   - In session mode when live=<id> is present: join the private channel, track presence (role coach), and
     broadcast a state on every change: moving through the chapter, switching chapter, flipping the board,
     playing free-analysis moves, and drawing, changing or removing arrows and circles (send the final shape
     set, throttled to one message per 50ms). Also answer `request_state` with the current state. Save a
     snapshot with saveLiveState at most once per 1.5 seconds and when sharing changes.
   - Header per docs/design/images/coach-session-live.png: LIVE pill and timer, a connection chip from
     presence ("{student} connected", "waiting for {student}", "{student} is looking around"), the Sharing
     switch (off = send {sharing:false} and stop sending states; on = send the current state), an End session
     button (confirm, then endLiveSession and broadcast `ended`, then go to the study) and Exit (leave without
     ending). Closing or reloading the tab must NOT end the session.
   - Never broadcast engine lines, the evaluation, the evaluation bar or the private notes.
   - A banner "Session in progress with {student} · Resume" on the dashboard and studies pages while the
     coach has an active session.

5. Quality
   - Handle errors visibly (a small status chip "Reconnecting..." when the channel drops).
   - Keep the existing responsive and no-page-scroll rules for the session screen.

Rules
- Server-side validation of every id; never trust ids from the client. No secret keys in client code. No
  new packages without asking.

When done
- List the files you created and changed and anything in the migration you recommend changing.
- Give me a test checklist: start a session and see the row in Supabase, open the coach page in two tabs
  (the second must see "session in progress"), reload the coach page (the session continues), pause and
  resume sharing, end the session, try starting a second session, and try as a student account to call the
  coach server actions (they must fail).
- Do not build the student side yet.
```
