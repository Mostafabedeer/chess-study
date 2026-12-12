# Prompt 22: live sessions, part 2 (student notification and live board)

Run this after prompt 21 works (the coach can start and broadcast a live session).

```
Read AGENTS.md first, then docs/product/live-sessions.md, docs/screens/live-session.md, docs/screens/student.md,
docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md and docs/product/routes.md. Look at
docs/design/images/: student-live-banner.png, student-live.png and student-live-phone.png, and re-read the
src/lib/live module from prompt 21.

IMPORTANT: do not change anything that exists. Never touch the board component, drawing, move annotations or
any route. The student must never load the engine code or files. You only ADD the student side of live
sessions.

1. Notification (all student pages)
   - In the student layout, a hook useActiveLiveSession(): query the student's active session on load, and
     subscribe with Realtime Postgres Changes to public.live_sessions filtered by student_id=eq.<me> (insert and
     update). Treat a session as ended when status is ended or updated_at is older than 3 hours.
   - When a session is active, show the banner from student-live-banner.png under the top bar (green dot,
     "Your coach started a live session", coach name, study, "started N minutes ago", a Join session button), a
     green LIVE pill in the top bar, and prefix the page title with "(Live)". It appears and disappears in
     real time without a refresh. When the session ends, show "Session ended" briefly, then remove it.
   - Optional browser notification: a small "Notify me" link in the banner asks for Notification permission
     once and, if granted, shows a notification when a new session starts while the tab is in the background.
     Store the choice in localStorage. No sound.

2. Live page /live/[sessionId] (student only)
   - Server side: check that the signed-in user is the student of this session. If it does not exist or is not
     theirs, show "Study not found" like the other student pages. If it is ended, show the "Session ended" page
     with a button to open the study chapters normally.
   - Client side: join the private channel session:<id> (same helper as the coach), track presence (role
     student, name, detached flag), load the snapshot from live_sessions.state as the initial state, send
     `request_state`, and apply every `state` event in seq order (ignore older seq and ignore anything that is
     not from the coach). Also react to `ended` and to the coach's presence leaving ("Coach disconnected,
     waiting...").
   - Board: the existing board component in read-only mode, showing the coach's position, last move,
     annotation badge, arrows and circles, orientation and chapter. When the chapter changes, load that chapter
     (normal RLS read) and show its move list with the coach's current move ringed. A temporary free line
     from the coach is shown as an extra line of moves.
   - The student may draw temporary shapes for themselves as before; nothing the student draws is sent.
   - "Look around by yourself": detaches the student (they can step through the chapter and variations locally;
     presence shows detached) and the chip becomes "Back to coach" with "Coach is on move N"; Back to coach
     re-syncs to the latest state.
   - If the coach pauses sharing (sharing:false), dim the board and show "Your coach paused sharing" until it
     resumes. Keep showing the last position behind the overlay.
   - "Ask your coach": use the existing comments feature, attached to the chapter and the move the coach is
     showing (ply, san, fen). Keep the existing privacy and rate limit.
   - Layout and look exactly as student-live.png (desktop) and student-live-phone.png (phone): left status
     and chapter list, center board, right moves, coach comment and ask box; breadcrumbs "My studies / {study} /
     Live session". No engine, no evaluation bar. Follow docs/design/responsive.md: on desktop the page is 100dvh
     with no page scroll and the board is the largest square that fits; under 900px the board is full width and
     sticky at the top.
   - Reconnection: if the channel drops, show a small "Reconnecting..." chip and re-sync on return (request the
     state again).

3. Security and quality
   - A student must not be able to join another student's session, send a `state`, or see sessions of other
     students (RLS and the channel policies already enforce this; also ignore wrong senders in the client and
     never trust the payload without validating its shape).
   - Escape every text from the payload. Keep payload size small.
   - Verify with a production build that no engine or stockfish file is loaded on /live/[sessionId] or any
     student route.

Rules
- No new packages without asking. No database changes unless you find a real bug; then write a new migration
  and tell me.

When done
- List the files you created and changed.
- Give me a test checklist using two browsers (coach in one, student in a private window):
  1) the coach starts a session and the student sees the banner within about 2 seconds without refreshing
  2) Join, and the board matches the coach's position
  3) the coach moves, flips the board, switches chapter, draws arrows and circles: all appear on the student's
     board within about half a second
  4) the student reloads and rejoins at the coach's current position
  5) Look around, then Back to coach
  6) the coach pauses sharing, resumes, and ends the session; the student sees each state
  7) the student asks a question and the coach sees it in Comments
  8) a second student account cannot open the live URL, and the engine is never loaded for the student
  9) works on a phone-size window.
```
