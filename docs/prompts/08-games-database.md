# Prompt 8: the games database

Run this only after prompt 7 works (session mode and the engine work, and student pages do not load the engine).

```
Read AGENTS.md first, then docs/product/decisions.md, docs/design/tokens.md,
docs/screens/coach-games.md, docs/design/images/README.md, and supabase/migrations/.
Look at these PNGs in docs/design/images/: games.png, game-empty.png, import-pgn.png, game-detail.png.

Do build step 7 from docs/product/roadmap.md: the games database. There is NO search by position, and
students do not upload games (the games table stays coach-only for now).

1. Database: write supabase/migrations/0006_games_search.sql (do not edit earlier migrations)
   - Add games.fingerprint (text) and games.year (int). The fingerprint is a hash of the normalized
     players, date, result and move text, used to skip duplicates. Add a unique index on
     (owner_id, fingerprint).
   - Enable the pg_trgm extension and add trigram GIN indexes on lower(white), lower(black), lower(event)
     and lower(opening) so partial-name searches stay fast, plus btree indexes on (owner_id, year) and
     (owner_id, result).
   - Tell me to run it and to regenerate src/types/database.types.ts.

2. PGN import (src/lib/chess/pgn-import.ts, plain TypeScript, no React)
   - Split a multi-game PGN file into games and read the headers: White, Black, WhiteElo, BlackElo,
     Result, Event, Date (partial dates like 2025.??.?? keep year only), ECO, Opening. Reject a game with
     no moves or with illegal moves (validate with chess.js and report the game number and the reason).
   - Normalize player names (trim, collapse spaces) and results (1-0, 0-1, 1/2-1/2, *). Compute the
     fingerprint.
   - Add unit tests if the project already has a test runner; if not, tell me and do not install one.

3. Import dialog (import-pgn.png), shared with the study editor
   - Two destinations: "Add to games database" and "Add as chapters of a study" (the second already
     exists from prompt 3; keep it working). From /games the default is the database; from the editor
     the default is the study.
   - Parse in the browser with a progress bar, then send the games in batches of about 200 to a Server
     Action that inserts them for the signed-in coach (owner_id set on the server) and skips
     duplicates (on conflict do nothing). Max file size 20 MB; in demo mode (NEXT_PUBLIC_DEMO_MODE is
     "true") max 200 KB. Show a summary: "Imported 480 games, 12 duplicates skipped, 3 failed" with an
     expandable list of the failures. Never block the page while importing.

4. Games list: /games (games.png and game-empty.png)
   - Title "Games database", an "Import PGN" button, a search box (matches white, black, event or
     opening, partial and case-insensitive), filters for result, opening (text or ECO) and year, and a
     table: white (with rating), black (with rating), result, opening, event, date, source (always
     "Coach" for now) and an "Add to study" button on each row. Sort by date, newest first. Show the
     total count and paginate 50 per page with the filters kept in the URL search params.
   - Empty state exactly as in game-empty.png ("No games yet", Import PGN). A different empty state for
     "no results for these filters" with a "Clear filters" button.
   - Add loading.tsx and error.tsx like the other coach pages.

5. Game detail: /games/[id] (game-detail.png)
   - Board (read-only PgnViewer) with the player names and ratings above and below, the game details
     (opening, result, event, date), the move list, the EnginePanel from prompt 7 (coach only, off by
     default), and these buttons: "Add to study", "Open in session", "Download PGN" and "Delete game"
     (confirm; hidden in demo mode).
   - "Add to study": a dialog to pick one of the coach's studies (or "New study" with a title and
     category). It creates a chapter titled "White - Black" with the game's PGN at the end of the study.
     Reuse the code from the chapter import.
   - "Open in session": opens /session/game/[gameId], the session layout from prompt 7 for a game with
     no study (hide the private notes box there, since notes belong to a study; leave out the student
     picker).

Data and security
- Server Components for reading and Server Actions for writing, with the normal server Supabase client
  (RLS applies). Never use the admin client here. Validate everything on the server (lengths, ids, batch
  size of at most 500, and re-validate the PGN of every game before inserting).
- Escape all text from PGN headers when rendering. Students and other users must not reach /games
  (the proxy and RLS already protect it; also check the role in each Server Action).

Rules
- Client components only for the import dialog, filters, dialogs and the viewer. Data access in
  src/lib/data/. Real buttons and labels, visible focus, no new colors beyond docs/design/tokens.md.

When done
- List the files you created and changed, and remind me to run migration 0006 and regenerate types.
- Give me a checklist to test: import a PGN with several games and one bad game, import the same file
  again (duplicates skipped), a large file of a few thousand games (the page stays responsive), search
  by a partial player name, the filters and pagination, Add to study, Open in session, Download PGN,
  Delete game, the empty states, and /games as a student (must redirect).
- Do not start the polish step.
```
