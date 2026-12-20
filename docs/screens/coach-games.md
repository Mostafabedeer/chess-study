# Coach: games database

Coach only. Desktop first. The import dialog is also reachable from the study editor. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: games database: `/games`

![Coach: games database](../design/images/games.png)
Title, "Import PGN". Search box plus filters (result, opening, year). Table: white, black, result, opening, event, date, source (Coach or a student's name), "Add to study" button on each row. Empty state: "No games yet" with "Import PGN".
![Coach: games database, empty](../design/images/game-empty.png) No search by position.

### Teach a game live (dialog on the game detail page and in the games list)

![Dialog: teach a game live](../design/images/teach-game-live.png)

The primary button on a game is **Teach live**. It opens a dialog with the game name, a list of students (online ones marked) and a checkbox "Keep this game in the student's Lessons after the session". "Start live session" adds the game to the student's automatic Lessons study, then starts the live session on it. The other buttons are Add to study, **Analyze privately** (the old "Open in session": the coach's private board with the engine, not shared) , Download PGN and Delete game.

### Coach: game detail: `/games/[id]`

![Coach: game detail](../design/images/game-detail.png)
Board (520px) with player names, game title and details, move list. Buttons: "Add to study" (choose a study, creates a chapter), "Open in session". Engine row (off).

### Dialog: import PGN

![Dialog: import PGN](../design/images/import-pgn.png)
Drop zone or "Choose file". Choose destination: add to the games database or add as chapters of a study. "Cancel" and "Import".
