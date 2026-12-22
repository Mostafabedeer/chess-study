# Product decisions

Do not change without asking the owner.

- Two roles: `coach` and `student`. Students only see studies assigned to them.
- Every study has exactly one category (opening, middlegame, endgame, strategy, tactics, and more). Categories are rows in a table the coach can edit.
- The engine is for the coach only. Students never see engine output. Session mode starts with the engine off.
- Games database features: PGN import, search by player, opening, event and result, "Add to study" from a game, open a game in session mode, games from students. There is NO search by position.
- Studies can be shared with several students at once (from the study) or assigned from a student's page.
- Comments: students comment on a move (`ply`) of a chapter; the coach replies in the comments inbox. A reply is a comment with `parent_id`.
- The coach sees when each student last viewed each study (`assignments.last_viewed_at`).
- Board look: blue-grey squares (like ChessBase) with the Lichess default piece set (cburnett). Keep the credit to Colin M.L. Burnett (GPLv2+) on an About or licenses page.
- Students are invited by email; they set a password on the accept-invite screen. There is no public sign-up.
- Demo mode: the real app is invite-only and has no public sign-up. For the portfolio, a separate demo deployment on its own Supabase project (`NEXT_PUBLIC_DEMO_MODE=true`) shows "Try as coach" and "Try as student" buttons, uses fake data that resets every night, and blocks destructive actions. See `docs/product/demo-mode.md`.
- Invites expire after 7 days (`invites.expires_at`) and can be used once. The email entered on the accept-invite screen must match the invite.
- Source code is PRIVATE (owner decision, December 2026). No GPL, AGPL or LGPL component and no non-commercial asset may ship in the app. The GPL parts used so far (the `chessground` board, the merida pieces, and how Stockfish is delivered) are being replaced: the board becomes `react-chessboard` (MIT) behind our board wrapper, with our own overlay for the pieces we need beyond it; see `docs/product/licenses.md` and prompts 25 to 27. The app is planned as a paid subscription product for coaches (SaaS).
- Comment threads are private: a student sees only their own comments and the coach's replies to them, never other students' comments. The coach sees all comments on their studies. (Enforced in RLS by migration 0004.)
- Board look: the Lichess "blue" board colors with the "merida" piece set. Move annotations (!, ?, ?? and so on) show as colored badges on the board and as colored backgrounds in the move list. The evaluation bar and the overall advantage are engine output, so they are for the coach only.
- Live sessions: the coach leads and the student's board follows in real time (Supabase Realtime private Broadcast, Presence and Postgres Changes). The student is notified when a session starts. Study sessions only; the engine is never sent to the student. See `docs/product/live-sessions.md`.
- Homework and exercises: the coach builds exercises (position plus correct lines) and assigns homework with a due date; students solve with instant checking. The check happens in the database, and students never receive the solution until solved or given up. See `docs/product/homework.md`.
- Board editor: the coach can set up any position (pieces, side to move, castling, en passant) and use it for an exercise, a study chapter, a private analysis or a live lesson. See `docs/screens/board-editor.md`.
