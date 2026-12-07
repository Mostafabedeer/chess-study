# Design tokens

Match the screenshots in `docs/design/`.

## Colors (dark theme)

| Token                   | Value             | Use                                  |
| ----------------------- | ----------------- | ------------------------------------ |
| background              | #14171c           | page                                 |
| panel                   | #1c2027           | cards, panels, inputs' surround      |
| panel-2                 | #232932           | selected rows, secondary buttons     |
| border                  | #2a2f38           | all borders                          |
| text                    | #e8eaed           | main text                            |
| text-soft               | #c4cad2           | body text on panels                  |
| text-muted              | #9aa3ae           | labels, hints                        |
| accent                  | #4fb3a3           | primary buttons, links, active chips |
| accent-text             | #0b1a17           | text on accent                       |
| arrow                   | #e8a33d           | board arrows                         |
| error-bg / error-border | #2a1a1a / #6b2f2f | error banner                         |

## Board and pieces

- Light squares #e7e7e7, dark squares #7c8bb4, frame #3e4961 (about 12px), radius 6px.
- Pieces: the Lichess default set `cburnett`, from the `chessground` package CSS (`chessground/assets/chessground.cburnett.css`, piece sprites). Do not import `chessground.brown.css`; the board uses the colors above. Credit: Colin M.L. Burnett (GPLv2+).
- Last-move and selected highlights: use a light yellow overlay on the board; arrows use the arrow color.

## Type

- Font: system UI stack (`system-ui, -apple-system, Segoe UI, sans-serif`). Move lists use a monospace stack (`ui-monospace, Menlo, monospace`).
- Page title 28px/600, dialog title 20px/600, body 15px, small 13 to 14px, section label 12px uppercase with letter spacing.

## Shape and spacing

- Radius: buttons and inputs 8 to 10px, cards 12px, dialogs 16px, chips fully rounded.
- Page padding 24px, card padding 18 to 20px, dialog padding 24 to 32px, gaps 8, 12, 16 or 24px.
- Buttons 44px tall (46px in forms). Primary: accent background, accent-text, weight 600. Secondary: panel-2 background, text color.
- Top navigation on coach screens: 56px bar with the brand, links to Studies, Games and Students, and the user label on the right.

## Board sizes in the designs

Study editor up to 640px, session mode and game detail up to 720px, student viewer up to 640px on desktop (context left, move details right) and full width on a phone. Boards stay fluid within their available column width.

## Demo banner

Full-width strip, 36px tall, accent background (#4fb3a3), accent-text color (#0b1a17), 14px text, link underlined on the right.
