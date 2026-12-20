# Design tokens: "midnight"

The look of the app: calm, clean, dark. Deep navy surfaces, one periwinkle accent, serif headings, rounded cards, almost no decoration. Reference: the design canvas (screens named in `docs/design/images/README.md`).

## Colors
| Token | Value | Use |
| --- | --- | --- |
| background | #080e1d | page background (with a soft radial glow #10214a at the top center) |
| card | #0e172e | cards, nav bar (at 70% opacity), dialogs |
| card-2 | #131f3d | inputs' surround, icon tiles, secondary buttons, rows |
| card-3 | #1a2850 | selected or highlighted rows, active segment |
| border | #1f2d52 | every border (1px) |
| text | #eef2fb | main text |
| text-2 | #b0bbd4 | body text on cards, secondary labels |
| muted | #8492b4 | hints, captions, numbers, small labels |
| accent | #7b97f2 | primary buttons, links, active states, progress |
| accent-text | #07102a | text on accent |
| evaluation-track | #232c44 | track for the evaluation bar beside the board |
| danger-text / danger-border | #f29aa0 / #4a2a35 | delete buttons |
| error-bg / error-border | #2a1a24 / #6b2f3f | error banner |
| overlay | rgba(4, 8, 20, 0.72) | behind dialogs |
Category pills (text on tint): Opening #7ee8d2 on rgba(90,209,184,.14); Tactics #f5c451 on rgba(242,176,30,.14); Endgame #8bc4f5 on rgba(86,180,233,.14); Middlegame #c7a9f2 on rgba(180,138,230,.14); Strategy #f29aa0 on rgba(219,48,49,.16).
Contrast: text and text-2 on card are 7:1 or more; muted on card is about 5.5:1; accent-text on accent is 7:1.

## Type
- Headings: Newsreader (serif), weights 400 and 500, letter-spacing -0.02em. Page title 42 to 48px, section title 28px, card title 22 to 26px. The logo word is lowercase "chessstudy" in Newsreader 22px.
- Everything else: Inter, weights 400, 500, 600. Body 15 to 16px, secondary 14px, captions 12 to 13px, small section labels 11px uppercase with 0.12em letter spacing.
- Moves and engine lines: ui-monospace (Menlo, Consolas) 15px.
- Load both with `next/font/google`. Use `font-display: swap`.

## Shape, spacing, elevation
- Radius: cards 22px, dialogs 24px, nav bar 20px, buttons and inputs 12px, pills 999px, board 14px.
- Borders instead of shadows. No drop shadows except the dialog overlay.
- Page content width: 1040 to 1100px centered on list pages, 760 to 780px on single-column pages, full width on board screens. Card padding 22 to 28px; gaps 14, 18 or 22px.

## Components
- **Nav bar:** floating, 16px from the top and 24px from the sides, 56px tall, 1px border, radius 20, background card at 70% opacity. Left: logo mark (a 2x2 grid of rounded squares, two accent and two #c9d4fb) plus the wordmark, then links (14px, active link text color with weight 600, others text-2). Right: coach shows the user name; student shows "name · Student", Settings and Sign out.
- **Buttons** (44px tall by default, 40 or 46 in dense places): primary = accent background, accent-text, weight 600; secondary = card-2 background and border; ghost = transparent with border; danger = transparent with danger text and danger border. Optional 16px leading icon.
- **Cards:** card background, 1px border, radius 22.
- **Selects and inputs:** 44 to 48px tall, background (the page color), 1px border, radius 12, 15px text.
- **Switch (engine):** a pill with a small toggle and a label ("Off · Enable" / "On · Coach only"); on = accent background.
- **Segmented control:** a bordered pill group; the active segment uses card-3.
- **Breadcrumbs:** 14px, items text-2 separated by a small chevron in muted, the last item text color with weight 600. Appear above the page title on the chapters pages, the editor, session mode, game detail and the student viewer.
- **Chapter list (sidebar and session card):** no boxes. Each item has a 2-digit number (muted), the title (14px, two lines max, ellipsis) and a small meta line (move count). The active item has a card-3-ish tint (rgba(123,151,242,.10)), bold text and a 3px accent bar at its left edge.
- **Move list:** inline moves in monospace with muted move numbers; each move is a chip with 8px radius. Annotated moves use the move-quality colors below; the current move gets a 2px accent ring on top of that.
- **Progress:** 4 to 6px bars with a card-3 track and an accent fill, or a 42px ring on phone cards.
- **Dialogs:** centered, 520 to 720px wide, radius 24, 32px padding, serif title 32px, a close button (40px, card-2) at the top right; full-screen sheets on phones.
- **States:** skeleton blocks in card-3; error banner with a Try again button; empty states are a serif title, one line of text and one primary button.

## Board, pieces and move quality (unchanged by the redesign)
- Squares: Lichess blue. Light #dee3e6, dark #8ca2ad. Square colors follow the real board (a1 dark, h1 light, a8 light, h8 dark). Coordinates, last-move highlight rgba(155,199,0,.41), and the blue frame around the board stay as built.
- Pieces: built-in Cburnett set supplied by `react-chessboard`; credit Colin M.L. Burnett and BSD license notice are in `THIRD_PARTY_NOTICES.md`.
- Arrows and circles: drawn with the Lichess brushes (green #15781B, red #882020, blue #003088, yellow #e68f00). The drawing mechanism is unchanged.
- Move quality: `??` #db3031 (white text), `?` #f2b01e, `?!` #56b4e9, `!?` #b48ae6, `!` #81b64c, `!!` #26a69a; dark text (#14171c) on all but red. Badge on the board and colored chip in the move list, as built.

See `docs/design/responsive.md` for how screens adapt, and `docs/design/changes.md` for behaviors that must not change.
