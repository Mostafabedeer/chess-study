# Prompt 23a: audit the live sync fix (read first, change only if needed)

Run this after Cursor's own sync fix (commit c0d63f8). It decides whether prompt 23 is still needed.

```
Read docs/product/live-sessions.md (Channel events), then the live code in src/lib/live and the coach and
student live pages. Do NOT change any code until you have reported the answers below.

Answer with file names and short code excerpts:
1. How does the student's board get its position today? Is it ALWAYS set from a fen sent by the coach, or is
   it rebuilt from the chapter-tree path plus a list of moves? If it is rebuilt, say exactly where, and what
   happens when the coach plays moves that are not in the chapter.
2. What does the coach send in each `state` message today (list every field)? Is it a full snapshot or a
   change since the last message? Is the position (fen) included?
3. The student asks for a fresh snapshot after 3 seconds without an "accepted" update. If the coach is idle
   and resends or replies with a state that is the same as the one the student already has, is that state
   counted as accepted, or dropped? Could this make the student send request_state every 3 seconds forever,
   or show an "out of sync" chip while everything is fine? Prove it with a test or a trace.
4. What are the ordering rules (epoch and seq)? What happens when the coach reloads the page or reconnects
   (does seq restart, and would the student discard valid messages)?
5. Are saves to live_sessions (saveLiveState) ever allowed to overwrite a newer state with an older one, or to
   delay a broadcast?
6. Write a test (or dev script) for this exact sequence and report the result: the coach plays 30 moves that
   are not in the chapter (with a capture, castling, promotion and a check), flips the board, draws and removes
   arrows, switches chapter and back; the simulated student DROPS every 5th message and receives the rest out of
   order in one case. After the last message the student's fen must equal the coach's fen.

Then give me a recommendation: either "the current fix is enough" with the evidence, or the list of what still
needs the authoritative-fen design (docs/prompts/23-fix-live-sync.md). Wait for my answer before changing code.
```
