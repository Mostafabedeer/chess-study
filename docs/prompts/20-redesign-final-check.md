# Prompt 20: final check of the redesign

Run last, after prompt 19.

```
Read AGENTS.md first, then docs/design/tokens.md, docs/design/responsive.md, docs/design/changes.md,
docs/design/images/README.md, docs/product/routes.md, docs/product/security-checklist.md.

IMPORTANT: this is a RESTYLE. Do not change behavior, data, routes or layouts that already exist.
Never touch these (see docs/design/changes.md): the board component and its behavior, the drawing of arrows
and circles (right-click or Shift+click, key-modifier colors, saved to the PGN), the move annotation badges
and colored moves in the move list and their meanings, the Lichess blue squares, the merida pieces, the
coordinates and the last-move highlight. Where the code differs from a PNG because I changed a layout on
purpose, the code wins; list such differences at the end and do not "fix" them.

1. Visual check: for every screen in docs/design/images/README.md, open the route at 1440 and 390 px wide and
   compare it with its PNG. Give me a table: screen, matches yes or no, and the difference. Fix differences
   that are mistakes; list the ones that come from my own layout changes without touching them.
2. Leftovers: find and remove old styles, unused colors, unused components and old navigation code that the
   redesign replaced. Check that no hard-coded hex color remains in components except in the board theme and
   the move-quality tokens.
3. Accessibility: contrast of every text and border color against its background, visible focus on every
   control, labels, headings order, dialogs closing with Escape, and reduced motion. Fix with the smallest
   change and list each fix.
4. Behavior regression: confirm that these still work exactly as before: drawing arrows and circles (right-click
   and Shift+click, four colors, saved to the PGN), the move annotations (badges and colored moves), engine on
   and off, comments and replies, invites, sharing, PGN import and export, demo-mode restrictions.
5. Performance: run next build and report the size of each route; tell me if the fonts or any route got
   noticeably heavier.
6. Update docs/design/changes.md with the final list of my layout changes, and README.md with a short
   "Design system" section.

Rules
- No new packages without asking me. No database changes. Use the shared components in src/components/ui/
  instead of one-off styles. Colors, fonts and sizes come only from docs/design/tokens.md (as theme tokens,
  never hard-coded hex values in components).
- Real <button>, <a>, <label> and <input>; visible focus; text contrast of 4.5:1 or more; touch targets of 44px
  or more on phone layouts.

When done
- Give me the tables and lists above, then run lint and build and report the result.
```
