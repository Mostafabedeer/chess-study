# Design changes made by the owner

The PNGs in `docs/design/images/` are the first design. The owner changed some screens afterwards. For every screen listed here (and any other screen that already exists in the code), the current code is the truth. Do not revert these screens to the PNGs.

Keep this list up to date. Add a line for every screen you change on purpose.

| Screen | What changed | Updated PNG? |
| --- | --- | --- |
| (example) Study editor | Moved the comment box above the move list | no |
| App navigation | Redesigned as a floating midnight navbar; board screens reserve its 72px slot | no |
| Auth, student lists, settings and About | Restyled with shared midnight components while preserving routes, actions and existing account layouts; progress/resume indicators are not shown because the current schema does not store them | no |
| Coach dashboard | Added the Today action list, stat cards and recent-comment panel using existing dashboard data and routes | no |
| Studies list | Added a categorized study list and responsive rows; the heading and category management stay visible in the empty state, no completion progress is shown because the schema has no progress metric, and thumbnails are decorative because the list query has no position preview | no |
| Study overview and chapters | Restyled study details, actions and chapter rows with move counts parsed from PGN and existing edit timestamps | no |
| Games database | Restyled filters and results with a mobile card layout; search, result, opening, year, pagination and add-to-study behavior are unchanged | no |
| Coach students | Restyled student selection, pending invites and assignment rows while retaining demo-mode restrictions | no |
| Coach comments | Restyled new/answered comment cards and reply forms while preserving editor deep links and reply actions | no |
| Board screens | Added route breadcrumbs, shared chapter lists, midnight cards and viewport-constrained desktop/mobile layouts around the existing boards; progress percentages remain omitted because no completion data is stored | no |

Rule for the AI assistant: when a prompt touches one of these screens, keep the current layout and only add what the prompt asks for.

## Behaviors that must NOT change in the redesign
The redesign changes how the app looks, not how the board works. Keep these exactly as they are in the app now:

1. **Drawing arrows and circles on the board** (prompt 13): right-click or Shift+click, the key-modifier colors (none = green, Ctrl or Shift = red, Alt, Command or Meta = blue, one of each = yellow), the Lichess brush colors and transparency, drawing again to remove, the saving to `[%cal]` and `[%csl]` in the PGN, temporary shapes on session and game boards, and the touch tool buttons.
2. **Move annotations** (prompt 12): the colored badge on the destination square of the move, the colored background on annotated moves in the move list, and their meaning and colors (`??` red = blunder, `?` amber = mistake, `?!` blue, `!?` purple, `!` green = good move, `!!` teal = brilliant), the current-move ring on top, and the "Show move annotations" toggle.
3. **The board itself:** the Lichess blue squares, the merida pieces, the coordinates, and the last-move highlight.

The redesign may restyle the cards, text and buttons around the board, but must not touch the board component's behavior or these colors.

