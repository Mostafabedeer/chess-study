# Responsive rules

The design canvas shows fixed-size screens (1440 wide desktop, 390 wide phone). The real app must adapt to every window size. These rules are part of the design.

## 1. Screens with a board fit the viewport (the most important rule)

Applies to: study editor, session mode, game session, game detail, student viewer, and `/dev/board`.

- On desktop and landscape tablets (width 900px and up) the page itself NEVER scrolls vertically. The screen is exactly one viewport tall (`100dvh`, not `100vh`).
- The board is as large as it can be: the biggest square that fits in the space left by the header and toolbar. Making the window taller makes the board bigger; making it shorter makes it smaller. It never forces a page scrollbar.
- The side panels (moves, comments, engine) scroll INSIDE their own column when they are long. Only those columns scroll, never the whole page.
- The evaluation bar is exactly as tall as the board and sits beside it.

### How to build it (CSS only)

```
shell:      height: 100dvh; display: grid; grid-template-rows: auto auto 1fr; overflow: hidden;
main row:   min-height: 0; display: grid; gap: 24px;
            grid-template-columns: [rail 280px]? [board-area 1fr] [panel clamp(360px, 30vw, 480px)];
board-area: min-height: 0; min-width: 0; container-type: size; display: grid; place-items: center;
board:      width: min(100cqw, 100cqh); aspect-ratio: 1;      /* largest square that fits */
panel:      min-height: 0; overflow-y: auto;                  /* only this scrolls */
```

- Every grid or flex child that must shrink needs `min-height: 0` (and `min-width: 0`), otherwise it grows and the page scrolls.
- Chessground does not notice a container resize by itself: call `redrawAll()` (or the library's resize hook) from a `ResizeObserver` on the board container, so pieces, arrows, circles and badges stay aligned.
- Coordinates, badges and arrows must scale with the board size (use the board's size, not fixed pixels).

## 2. Breakpoints

| Width                                 | Layout                                                                                                                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1280 and up                           | Full layout: chapter rail (where the screen has one), board, right panel.                                                                                                                           |
| 1024 to 1279                          | Same, with a narrower right panel (360px). The chapter rail collapses into a chapter select above the board.                                                                                        |
| 900 to 1023 (landscape tablet)        | Board and right panel side by side; no rail. Still no page scroll.                                                                                                                                  |
| Under 900 (phone and portrait tablet) | One column. The board is square, the full width, and sticks to the top while the rest scrolls underneath. Prev and Next buttons (48px tall) sit directly under the board. The page may scroll here. |

On phones the board width is `min(100vw - 24px, 100dvh - header - 200px)` so the board and the move buttons are always visible together.

## 3. Screens without a board

Normal responsive pages: a centered container with a max width, grids that collapse to one column under 768px, tables that become stacked cards (or scroll sideways inside their own box) under 768px, dialogs that become full-screen sheets on phones. The page may scroll.

## 4. Always

- Use `dvh` units, never `vh`, so phone browser bars do not cut the board.
- Touch targets 44px or more. Text never smaller than 12px.
- Test with browser zoom at 125% and 150%: board screens must still show no page scrollbar on desktop.

## 5. Test checklist

Check these window sizes on every board screen: 1920x1080, 1440x900, 1366x768, 1280x720, 1024x768, 768x1024, 390x844, 360x640.

- Desktop and landscape sizes: no page scrollbar, the board is the largest square that fits, the panels scroll inside.
- Resize the window height with the browser dev tools: the board grows and shrinks smoothly, and arrows, circles, badges and coordinates stay aligned.
- Portrait and phone sizes: the board sticks at the top and the panel scrolls under it.
