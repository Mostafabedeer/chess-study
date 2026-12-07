# Coach: games database

Coach only. Desktop first. The import dialog is also reachable from the study editor. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: games database: `/games`

![Coach: games database](../design/images/games.png)
Title, "Import PGN". Search box plus filters (result, opening, year). Table: white, black, result, opening, event, date, source (Coach or a student's name), "Add to study" button on each row. Empty state: "No games yet" with "Import PGN".
![Coach: games database, empty](../design/images/game-empty.png) No search by position.

### Coach: game detail: `/games/[id]`

![Coach: game detail](../design/images/game-detail.png)
Responsive three-zone layout: game title, details, and actions on the left; a prominent board (up to 720px) with player names in the center; move list and engine on the right. Buttons: "Add to study" (choose a study, creates a chapter), "Open in session". Engine off by default. On narrower screens, context moves above the board and the move list stacks below.

### Coach: game session: `/session/game/[gameId]`

The same context-left, board-center, moves-and-engine-right layout. Pieces can be moved for temporary analysis, which is not saved to the game. Keep player names, navigation, orientation controls, promotion choices, and the engine available.

### Dialog: import PGN

![Dialog: import PGN](../design/images/import-pgn.png)
Drop zone or "Choose file". Choose destination: add to the games database or add as chapters of a study. "Cancel" and "Import".
