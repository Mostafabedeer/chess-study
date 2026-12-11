# Prompt 16: restyle sign-in and student screens

Run after prompt 15 works (check /dev/ui first).

```
Read AGENTS.md first, then docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md,
docs/design/images/README.md, docs/product/routes.md, docs/screens/auth.md, docs/screens/student.md.

IMPORTANT: this is a RESTYLE. Do not change behavior, data, routes or layouts that already exist.
Never touch these (see docs/design/changes.md): the board component and its behavior, the drawing of arrows
and circles (right-click or Shift+click, key-modifier colors, saved to the PGN), the move annotation badges
and colored moves in the move list and their meanings, the Lichess blue squares, the merida pieces, the
coordinates and the last-move highlight. Where the code differs from a PNG because I changed a layout on
purpose, the code wins; list such differences at the end and do not "fix" them.

Restyle these screens with the shared components, matching the PNGs in docs/design/images/ (file names are in
docs/design/images/README.md): login.png, forgot-password.png, student-accept-invite.png,
my-studies-desktop.png, my-studies-phone.png, my-studies-empty.png, student-chapters-desktop.png,
student-chapters-phone.png, settings.png, about.png, states-loading-error.png, not-found.png.

Routes: /login, /forgot-password, /accept-invite/[token], /my-studies, /my-studies/[id]/chapters, /settings,
/about, and the loading, error and not-found pages.

Details
- Auth screens: a centered card on the page glow with the logo mark and wordmark, a serif title, real fields
  and one primary button. Keep every existing field, validation message and link.
- /my-studies: serif greeting and subtitle, category segmented control (keep the ?category= filter), and
  cards (desktop grid of 3) or a list with progress rings (phone), "New" tag for studies not yet opened,
  empty state as in my-studies-empty.png.
- /my-studies/[id]/chapters: breadcrumbs "My studies / {study}", large serif study title, one card with
  numbered chapter rows (title, move count, a "Continue" tag on the chapter the student left off at,
  chevron). Keep how a row opens a chapter.
- Settings, About, 404, loading and error pages in the same style (About keeps all its credits).
- The student top bar uses AppNav (student variant). Do NOT restyle the student study viewer
  (/my-studies/[id]); that is prompt 18.
- Follow docs/design/responsive.md for the non-board screens: single column under 768px, dialogs as sheets.

Rules
- No new packages without asking me. No database changes. Use the shared components in src/components/ui/
  instead of one-off styles. Colors, fonts and sizes come only from docs/design/tokens.md (as theme tokens,
  never hard-coded hex values in components).
- Real <button>, <a>, <label> and <input>; visible focus; text contrast of 4.5:1 or more; touch targets of 44px
  or more on phone layouts.

When done
- List the files you changed.
- Give me a checklist to compare each screen with its PNG at 1440 and 390 px wide, and list any differences
  you left on purpose.
```
