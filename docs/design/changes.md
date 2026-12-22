# Design changes made by the owner

The PNGs in `docs/design/images/` are the first design. The owner changed some screens afterwards. For every screen listed here (and any other screen that already exists in the code), the current code is the truth. Do not revert these screens to the PNGs.

Keep this list up to date. Add a line for every screen you change on purpose.

| Screen                 | What changed                              | Updated PNG? |
| ---------------------- | ----------------------------------------- | ------------ |
| (example) Study editor | Moved the comment box above the move list | no           |
| Coach dashboard        | Added an active-session resume banner and student-aware session start action | no |
| Studies                | Added the active-session resume banner | no |
| Study chapter management | Kept chapter controls aligned on phones, tightened row spacing and let full chapter titles wrap | no |
| Manage categories      | Replaced arrow controls with accessible drag-and-drop ordering | no |
| Student management     | Added live-session start/resume to the selected student panel | no |
| Coach session mode     | Added live status, sharing and end controls around the existing board | no |
| Student pages          | Added the active-session banner, notification-permission feedback, LIVE navigation indicator, and phone navigation bell/avatar controls | no |
| Student live session   | Added the student-only synchronized board, local study controls and comments panel; hid board move-navigation arrows on desktop | no |
| Student study viewer   | Hid first/previous/next/last move arrow controls on desktop; phone controls remain | no |
| All dialogs            | Centered dialogs on both viewport axes; phone dialogs remain full-screen sheets | no |

Rule for the AI assistant: when a prompt touches one of these screens, keep the current layout and only add what the prompt asks for.

## Behaviors that must NOT change in the redesign

The redesign changes how the app looks, not how the board works. Keep these exactly as they are in the app now:

1. **Drawing arrows and circles on the board** (prompt 13): right-click or Shift+click, the key-modifier colors (none = green, Ctrl or Shift = red, Alt, Command or Meta = blue, one of each = yellow), native `react-chessboard` arrow rendering and square highlights, drawing again to remove, saving to `[%cal]` and `[%csl]` in PGN, temporary shapes on session and game boards, and the touch tool buttons. In the standalone study editor, a normal left-click removes all saved arrows and highlights for the current position from the PGN. During a synchronized live session, it hides the coach's annotations for the current position without deleting the saved PGN shapes and syncs that visibility to the student. Temporary shapes are cleared on a left-click or move.
2. **Move annotations** (prompt 12): the colored badge on the destination square of the move, the colored background on annotated moves in the move list, and their meaning and colors (`??` red = blunder, `?` amber = mistake, `?!` blue, `!?` purple, `!` green = good move, `!!` teal = brilliant), the current-move ring on top, and the "Show move annotations" toggle.
3. **The board itself:** the Lichess blue squares, the built-in Cburnett pieces, the coordinates, and the last-move highlight.

The redesign may restyle the cards, text and buttons around the board, but must not touch the board component's behavior or these colors.

## Board screens follow the new design

Except for the behaviors listed above, the board screens (study editor, session mode, game session, game detail, student viewer) take their layout from the redesign PNGs, not from my earlier layout changes. The code-wins rule applies to every other screen.
