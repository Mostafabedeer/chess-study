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

- Squares: Lichess "blue" board. Light #dee3e6, dark #8ca2ad. Square colors follow the real chessboard: a1 is dark, h1 is light, a8 is light, h8 is dark (so the top-left and bottom-right squares are light, with either orientation).
- Pieces: the Lichess "merida" set (Armando Hernandez Marroquin), files in `public/pieces/merida/` (wK.svg, bQ.svg, and so on), mapped to chessground's piece classes in CSS. Credit it on the About page.
- Last-move highlight: rgba(155, 199, 0, 0.41) over the two squares (as on Lichess). Arrows use the arrow color.
- Move-quality colors (badges and move list): `??` #db3031, `?` #f2b01e, `?!` #56b4e9, `!?` #b48ae6, `!` #81b64c, `!!` #26a69a. Text on them is dark (#14171c) except on red, which uses white.

## Type

- Font: system UI stack (`system-ui, -apple-system, Segoe UI, sans-serif`). Move lists use a monospace stack (`ui-monospace, Menlo, monospace`).
- Page title 28px/600, dialog title 20px/600, body 15px, small 13 to 14px, section label 12px uppercase with letter spacing.

## Shape and spacing

- Radius: buttons and inputs 8 to 10px, cards 12px, dialogs 16px, chips fully rounded.
- Page padding 24px, card padding 18 to 20px, dialog padding 24 to 32px, gaps 8, 12, 16 or 24px.
- Buttons 44px tall (46px in forms). Primary: accent background, accent-text, weight 600. Secondary: panel-2 background, text color.
- Top navigation on coach screens: 56px bar with the brand, links to Studies, Games and Students, and the user label on the right.

## Board sizes in the designs

Study editor 560px, session mode 640px, game detail 520px, student viewer 560px on desktop (chapters left, comments right) and full width (390px) on a phone.

## Demo banner

Full-width strip, 36px tall, accent background (#4fb3a3), accent-text color (#0b1a17), 14px text, link underlined on the right.
