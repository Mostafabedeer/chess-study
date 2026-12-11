# Design changes made by the owner

The PNGs in `docs/design/images/` are the first design. The owner changed some screens afterwards. For every screen listed here (and any other screen that already exists in the code), the current code is the truth. Do not revert these screens to the PNGs.

Keep this list up to date. Add a line for every screen you change on purpose.

| Screen                 | What changed                              | Updated PNG? |
| ---------------------- | ----------------------------------------- | ------------ |
| (example) Study editor | Moved the comment box above the move list | no           |
| Settings and About     | Added role-aware settings and a signed-in licenses page without changing existing screen layouts | no |
| Coach and student navigation | Linked account settings from the top bars and added an About link in the signed-in footer | no |
| Coach study editor | Added move-quality badges, display preferences, engine evaluation and shared Symbols controls; Chessground arrows/circles persist to PGN without replacing the editor layout | no |
| Student study viewer | Added move-quality badges, display preferences and temporary arrows/circles plus Symbols controls; no engine output is loaded for students | no |
| Coach study session | Added move-quality badges, display preferences, coach-only engine evaluation and temporary arrows/circles plus Symbols controls | no |
| Coach game detail | Added move-quality badges, display preferences, coach-only engine evaluation and temporary arrows/circles plus Symbols controls | no |
| Coach game session | Added move-quality badges, display preferences, coach-only engine evaluation and temporary arrows/circles plus Symbols controls | no |

Board: Lichess blue colors, merida pieces (prompt 11)

Rule for the AI assistant: when a prompt touches one of these screens, keep the current layout and only add what the prompt asks for.
