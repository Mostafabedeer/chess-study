# Prompt 23b: find why live sync stops until the student reloads

Run this after prompt 23 if the student's board still stops following the coach, and a reload of the student page fixes it.

```
Read docs/product/live-sessions.md (Channel events) and the live code: src/lib/live, the coach live session
code and the student live page. Do not change the look of anything, and never touch the board component,
drawing, annotations or the engine.

The clue: when the student's board stops following the coach, reloading the student page puts it at the coach's
position again, and from then on it follows the coach through many moves with no problem. So the FRESH JOIN
path works (database snapshot plus request_state reply) and the ONGOING path (live broadcast messages after
the page has been open for a while) fails. Find out why, with proof.

Step 1: one code path.
- Make the initial snapshot, the reply to request_state, and every live `state` event go through the SAME
  function (for example applyState(previous, incoming) in plain TypeScript) and the same validation, so there
  is no second way to update the board. Show me the before and after.
- The student's board must always be set from the received `fen`. Remove any place where the student rebuilds
  the position from a tree path or from moves.

Step 2: instrumentation (dev-only, NODE_ENV not production, removed from the production build).
- A small "Live debug" panel on both the coach and the student live screens (hidden behind a ?debug=1 query
  param), and matching console logs, showing: channel status changes (SUBSCRIBED, CLOSED, TIMED_OUT,
  CHANNEL_ERROR) with timestamps; presence of the other side; for the coach, every state sent (epoch, seq,
  fen hash); for the student, every state received with the result: ACCEPTED, or REJECTED with the exact reason
  (older seq, wrong epoch, wrong sender, bad payload, thrown error), plus the fen hash the board currently
  shows and "last message received N seconds ago".

Step 3: check these suspects and tell me which are true, with evidence from a real run:
(a) the channel silently closes or times out (for example after the access token refreshes, when the tab is in
    the background, or when the student's page re-renders) and the code never resubscribes; check that
    supabase.realtime.setAuth() is called again whenever the auth token refreshes, and that CLOSED,
    TIMED_OUT and CHANNEL_ERROR trigger a clean resubscribe;
(b) React re-renders or Strict Mode create two subscriptions, or the cleanup removes the wrong channel, so the
    handler that remains uses stale values captured when it was created (a stale closure: last seq, chapter,
    detached flag); check that handlers read current values from refs or a reducer;
(c) the ordering rule rejects valid messages: seq or epoch changes when the coach component remounts or
    reconnects, a seq that restarts, a seq that goes down when the coach takes a move back, or a seq taken from
    the database snapshot that is higher than live messages;
(d) the student is silently in "detached" or "looking around" mode, or the chapterId check is ignoring updates
    while the chapter loads;
(e) the heartbeat or the 3-second repair is not running because its timer was cleared by a re-render;
(f) broadcast messages arrive but applying them throws once and the handler stays broken afterwards.
Report the proven cause with the log lines that show it.

Step 4: fix the proven cause, and add the safety net: if the student has had no accepted state for 12 seconds
while the coach is present, or the channel status is not SUBSCRIBED, tear down the channel, create a fresh one
(setAuth first), reload the snapshot, and send request_state, exactly like a reload but without losing the
page.

Rules
- No new packages. No database changes. Keep engine, evaluation and notes out of the payload.

When done
- Tell me the proven cause and show the log excerpt that proves it.
- Give me the manual test: two browsers, the coach plays 40 moves off the chapter in several bursts, flips the
  board, switches chapter, reloads the coach, goes to a background tab for 2 minutes and comes back. The student
  must follow every step without a reload. The debug panels must show matching fen hashes.
```
