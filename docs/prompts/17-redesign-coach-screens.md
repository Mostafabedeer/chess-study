# Prompt 17: restyle the coach screens without a board

Run after prompt 16.

```
Read AGENTS.md first, then docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md,
docs/design/images/README.md, docs/product/routes.md, docs/screens/coach-home.md, docs/screens/coach-studies.md, docs/screens/coach-games.md, docs/screens/coach-students.md.

IMPORTANT: this is a RESTYLE. Do not change behavior, data, routes or layouts that already exist.
Never touch these (see docs/design/changes.md): the board component and its behavior, the drawing of arrows
and circles (right-click or Shift+click, key-modifier colors, saved to the PGN), the move annotation badges
and colored moves in the move list and their meanings, the Lichess blue squares, the merida pieces, the
coordinates and the last-move highlight. Where the code differs from a PNG because I changed a layout on
purpose, the code wins; list such differences at the end and do not "fix" them.

Restyle these screens, matching the PNGs: dashboard.png, studies.png, studies-empty.png, study-page.png,
new-study.png, manage-categories.png, share-study.png, invite-student.png, games.png, game-empty.png,
import-pgn.png, students.png, comments.png, settings.png (coach version).

Routes: /dashboard, /studies, /studies/[id] (the chapters page), /games, /students, /comments.

Details
- /dashboard: serif greeting, a "Today" card with three action rows (new questions with a Reply button,
  continue editing, start a session), four stat tiles, and the recent student comments card.
- /studies: PageHeader, a "Your studies" card with the category segmented control and a New study button;
  each study is a row with a small board thumbnail, title, "category · chapters · students", progress and a
  chevron. Keep the ?category= filter. Empty state as in studies-empty.png.
- /studies/[id]: breadcrumbs "Studies / {study}", large serif title, category pill and "N chapters · N
  students", and your four buttons on the right (Edit details, Delete study, Session mode, Share with
  students). Below, a "Chapters" heading with Add chapter and Import PGN buttons, and one card listing the
  chapters (2-digit number, title, move count and last edited, a "..." menu with the existing actions).
- Games list: filter row (search, result, opening, year, Apply filters, Clear), a table with white, black,
  result, opening, event, date, source and "Add to study"; empty state; the import dialog as in import-pgn.png.
  Under 768px the table becomes stacked cards.
- Students: list of students and pending invites on the left, the selected student's assigned studies on the
  right with Assigned or Assign buttons and "last viewed". Comments: New and Answered segmented control, each
  item with student, study and move, the reply box.
- All dialogs use the shared Dialog component. Keep all existing actions, permissions and demo-mode rules.
- The coach nav uses AppNav (coach variant). Do NOT restyle the board screens (editor, sessions, game
  detail); that is prompt 18.

Rules
- No new packages without asking me. No database changes. Use the shared components in src/components/ui/
  instead of one-off styles. Colors, fonts and sizes come only from docs/design/tokens.md (as theme tokens,
  never hard-coded hex values in components).
- Real <button>, <a>, <label> and <input>; visible focus; text contrast of 4.5:1 or more; touch targets of 44px
  or more on phone layouts.

When done
- List the files you changed.
- Give me a checklist to compare each screen with its PNG at 1440 and 1024 px wide, and list any differences
  you left on purpose.
```
