# Prompt 24: live sessions, student can move and draw

Run this after the live sync works (prompts 21, 22, 23 or 23b). First replace `docs/product/live-sessions.md`, `docs/screens/live-session.md` and `docs/design/images/README.md` in your repo, and export the two new PNGs: `student-live-control.png` and `coach-session-live-request.png`. Add the migration `0012_live_student_control.sql` (use the next free number).

```
Read AGENTS.md first, then docs/product/live-sessions.md (especially "Student control (two-way)" and
"Channel events"), docs/screens/live-session.md, docs/design/tokens.md, docs/design/changes.md and the live
code in src/lib/live and the coach and student live pages. Look at docs/design/images/student-live-control.png
and coach-session-live-request.png.

IMPORTANT: do not change the look of any other screen, and never touch the board component's behavior,
the drawing mechanism (right-click or Shift+click, key-modifier colors, same brush colors), the move
annotations, the engine or any route. You only ADD student control to live sessions.

Goal: the student can move pieces and draw arrows and circles during a live session, and the coach sees it
instantly. The coach stays the single writer of the shared board.

1. Database: use the migration that adds live_sessions.student_control (boolean, default false). Review it,
   tell me if you would change anything, and use the regenerated types after I run it.

2. State and events (src/lib/live, plain TypeScript with tests)
   - Add `studentControl` to the `state` payload and `by` ("coach" or "student") to every shape.
   - Add events: `action` (student to coach: kind move {from,to,promotion}, shapes (the student's shape set), or
     goto (a position inside the current line), with baseFen and actionId), `rejected` (coach to student:
     actionId and reason not_allowed, illegal, stale, paused or rate_limited), and `control_request` (student to
     coach).
   - Coach-side handler: apply an action only if studentControl is on, sharing is on, the sender is the
     session's student and is not detached, the move is legal (chess.js), baseFen equals the coach's current
     fen (otherwise reject as stale), and the student sent at most 10 actions per second. After applying, publish
     the new authoritative `state` exactly like a coach change (same epoch and seq rules, same full snapshot).
     Reply with `rejected` otherwise. Validate every field of the payload; never trust it.
   - Student moves are temporary: they extend the coach's free line and are never written to the chapter.
   - Shapes: merge by owner. A person removes only their own shape by drawing it again; the coach can clear
     all shapes. Shapes are cleared when the position changes, as today.
   - Add unit tests for: allowed and rejected actions, stale baseFen, rate limiting, two actions arriving at
     the same time, the coach moving first, shape ownership, and revoking control in the middle of an action.

3. Coach side (see coach-session-live-request.png)
   - A switch "Student can move" in the session header next to Sharing. It updates live_sessions.student_control
     (server action, coach only) and broadcasts the new state. It turns off by itself when the session ends.
   - When a control_request arrives, show the notice from the design with Allow (turns the switch on) and Not now
     (dismiss, with a short note to the student "Your coach is not ready yet"). Do not show the notice again for
     60 seconds after Not now.
   - The coach's own moves, drawing, navigation, engine and notes work as before; the existing "Add this line to
     the chapter" button also saves moves the student made.

4. Student side (see student-live-control.png)
   - When studentControl is true and the student is following (not detached): enable moving pieces on the board
     (legal moves only, promotion picker) and drawing (same mechanism and colors as the coach). Show the badge
     "You can move and draw" and the hint bar. Each move or shape change is sent as an `action` with baseFen and
     an actionId. Show the result immediately, and let the next authoritative `state` win; if a `rejected`
     arrives, snap back and show a short message (for example "Your coach moved first").
   - Clicking a move in the move list, and the Prev and Next buttons, send a `goto` action while control is on.
   - When studentControl is false: the board stays read-only and following; show an "Ask to move" button that
     sends control_request once (disabled for 60 seconds after, with the text "Request sent").
   - While detached ("Look around by yourself") nothing is sent. Shapes the student draws while control is off
     stay local, as before.
   - If the coach turns control off, the student's pending actions are dropped and the board returns to
     read-only without a reload.
   - The student never gets the engine or the evaluation. Student routes must still not load engine files.

5. Quality
   - Keep the existing responsive and no-page-scroll rules. On phones the "Ask to move" button and badge fit
     in the status row above the sticky board.
   - Use the dev fingerprint or debug panel to confirm both boards stay identical.

Rules
- Server-side checks for every database write (coach only). No new packages. Keep payloads small.

When done
- List the files you created and changed.
- Give me a two-browser test checklist: the coach turns the switch on; the student moves a piece (the coach's
  board updates); the student draws an arrow and a circle in each color; the student removes his own shape;
  both draw at the same time; the coach moves while the student is moving (one is refused cleanly); the
  student tries an illegal move and a promotion; the coach turns control off in the middle; the student asks to
  move and the coach allows and refuses; the student reloads; the coach reloads; looking around then Back to
  coach; 10 fast moves in a row. After each step the two fingerprints must match.
```
