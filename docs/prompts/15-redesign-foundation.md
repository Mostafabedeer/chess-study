# Prompt 15: redesign foundation (fonts, tokens, shared components)

Run this first. It changes no screen layout except the top navigation bar.

```
Read AGENTS.md first, then docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md,
docs/design/images/README.md, docs/product/routes.md.

IMPORTANT: this is a RESTYLE. Do not change behavior, data, routes or layouts that already exist.
Never touch these (see docs/design/changes.md): the board component and its behavior, the drawing of arrows
and circles (right-click or Shift+click, key-modifier colors, saved to the PGN), the move annotation badges
and colored moves in the move list and their meanings, the Lichess blue squares, the merida pieces, the
coordinates and the last-move highlight. Where the code differs from a PNG because I changed a layout on
purpose, the code wins; list such differences at the end and do not "fix" them.

1. Fonts: load Newsreader (400, 500) and Inter (400, 500, 600) with next/font/google and expose them as
   CSS variables. Headings use Newsreader, everything else Inter, moves and engine lines a monospace stack.
2. Tokens: add every color, radius and font from docs/design/tokens.md as theme tokens (Tailwind theme
   variables or CSS custom properties, whichever the project uses). Set the page background to the
   background token with the soft radial glow at the top center, the base text color, and a visible focus
   ring (2px accent outline with 2px offset). Remove old color values that are no longer used, but only
   after you check where they are used.
3. Build these components in src/components/ui/ (client only where needed), each with the variants in the
   tokens doc: Button (primary, secondary, ghost, danger; sizes 40, 44, 46; optional leading icon; link
   version), Card, Pill (category colors), Field (label + input, textarea, select), Switch, SegmentedControl,
   Breadcrumbs (items array, last item bold), ChapterList (items with number, title, meta; active item with
   tint and 3px accent bar; variants "sidebar" and "list"), Dialog (native <dialog>, focus trap, Escape,
   focus return, full-screen sheet under 640px), PageContainer (max widths 780, 1040, 1100), PageHeader
   (serif title, subtitle, actions), EmptyState, Skeleton, Alert (error banner with action), ProgressBar and
   ProgressRing, and MoveChip styles for the move list (quality colors from the tokens).
4. AppNav: the floating navigation bar from the tokens doc, in a coach variant (Studies, Games, Students,
   Comments with the new-comments count badge, the user name on the right) and a student variant (My studies,
   "name · Student", Settings, Sign out). Replace the current top navigation of the coach and student
   layouts with it. Keep every link and route as it is now. Under 768px the links collapse into a menu button.
5. Add a coach-only, development-only page /dev/ui that shows every component and variant, so I can review
   them in the browser.

Rules
- No new packages without asking me. No database changes. Use the shared components in src/components/ui/
  instead of one-off styles. Colors, fonts and sizes come only from docs/design/tokens.md (as theme tokens,
  never hard-coded hex values in components).
- Real <button>, <a>, <label> and <input>; visible focus; text contrast of 4.5:1 or more; touch targets of 44px
  or more on phone layouts.

When done
- List the files you created and changed.
- Run lint and build and give me the result.
- Tell me which old styles or colors are now unused.
```
