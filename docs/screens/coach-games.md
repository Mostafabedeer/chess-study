# Coach: games database

Coach only. Desktop first. The import dialog is also reachable from the study editor. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: games database: `/games`

![Coach: games database](../design/images/games.png)
Title, "Import PGN". Search box plus filters (result, opening, year). Table: white, black, result, opening, event, date, source (Coach or a student's name), "Add to study" button on each row. Empty state: "No games yet" with "Import PGN".
![Coach: games database, empty](../design/images/game-empty.png) No search by position.

### Coach: game detail: `/games/[id]`

![Coach: game detail](../design/images/game-detail.png)
Responsive three-zone layout: game title, details, and actions in a left panel that fills the available desktop height; a prominent board (up to 720px) with player names in the center; engine above a scrollable move list on the right. The workspace stays within the desktop viewport, and board size adapts to short screens. On desktop, select moves from the move list or use the left and right arrow keys; mobile shows previous/next buttons below the board. Engine recommendations stay on one row and show up to eight moves. Player labels show a side-color marker and, when PGN `%clk` annotations exist, the latest recorded clock for each player at the selected move. Games without clock annotations show no clock value. Buttons: "Add to study" (choose a study, creates a chapter), "Open in session". Engine off by default. On narrower screens, context moves above the board and the move list stacks below.

### Coach: game session: `/session/game/[gameId]`

The same context-left, board-center, moves-and-engine-right layout. Pieces can be moved for temporary analysis, which is not saved to the game. Move navigation arrows are available on mobile and hidden on desktop; the flip control is in the session header on desktop and below the board on mobile. Promotion choices and the engine remain available. On desktop, keep the workspace viewport-bounded and show engine recommendations one row at a time, capped at eight moves.

### Dialog: import PGN

![Dialog: import PGN](../design/images/import-pgn.png)
Drop zone or "Choose file". Choose destination: add to the games database or add as chapters of a study. "Cancel" and "Import".
