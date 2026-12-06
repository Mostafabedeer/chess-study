# Prompt 3: studies, categories and chapters

Run this only after prompt 2 works (the board, the move list and keyboard navigation work on /dev/board).

```
Read AGENTS.md first, then docs/product/decisions.md, docs/design/tokens.md,
docs/screens/coach-studies.md, docs/design/images/README.md, and supabase/migrations/0001_init.sql.
Look at these PNGs in docs/design/images/: studies.png, new-study.png, manage-categories.png,
study-editor.png, import-pgn.png, studies-empty.png (if it exists).

Do the first half of build step 3 from docs/product/roadmap.md: studies, categories and chapters
for the coach. Do NOT build annotation tools (arrows, comments, editing moves), sharing, students,
or session mode yet. Those come in the next prompts.

Shared coach layout
- A layout for the coach routes with the top navigation from the designs: brand "ChessStudy", links
  Studies, Games and Students, and the user label on the right. Highlight the current link.
- Create plain placeholder pages ("Coming soon") for /games, /students and /comments, and keep the
  /dashboard placeholder, so the navigation never leads to a 404.

Studies list: /studies
- Title "Studies", a "+ New study" button, category filter chips (All plus every category) that use
  the ?category=<id> search param, and a card grid: category label, title, "N chapters, N students"
  (students is 0 for now), as in studies.png. A card opens /studies/[id]/edit.
- Empty state: "No studies yet" with a "New study" button.
- Add loading.tsx (skeleton cards) and error.tsx (banner with a "Try again" button) as in the
  design states.

Dialogs (use the native <dialog> element or a small accessible component; trap focus, close on Escape,
return focus to the button that opened it)
- New study: title (required), description, category (select). "Cancel" and "Create study". After
  creating, go to the study's editor.
- Manage categories (opened from the studies page): list with up/down buttons to reorder
  (position), Rename, Delete (confirm; studies keep existing and just lose the category), and an
  input with "Add". Do not use drag and drop yet.
- Edit study details and Delete study (confirm) from the editor's top bar.

Study editor shell: /studies/[id]/edit
- Top bar: breadcrumb "Studies / {title}", a disabled "Session mode" button and a disabled
  "Share with students" button (they are built later; add a title tooltip "Coming soon").
- Left column (240px): the chapters list in position order, the active chapter highlighted,
  "+ Add chapter" and "Import PGN".
- Center and right: the PgnViewer from prompt 2, read-only, showing the selected chapter
  (?chapter=<id> search param; default to the first chapter). Show an empty state when the study
  has no chapters: "No chapters yet" with "Add chapter" and "Import PGN".
- Chapter actions (a small menu per chapter): Rename, Move up, Move down, Delete (confirm), and
  "Edit PGN" which opens a dialog with a textarea to paste or replace the chapter's PGN. Validate the
  PGN with src/lib/chess/pgn.ts before saving and show the error message if it is invalid.
- Add chapter dialog: title (required) and optional PGN (textarea), plus orientation (white or black).
  Store start_fen from the PGN's FEN header when there is one.

Import PGN dialog (as in import-pgn.png, but only the study option for now)
- Choose a .pgn file (max 1 MB) or paste text. A file can contain many games: create one chapter per
  game, titled from the Event header, or "White - Black", or "Chapter N". Skip and report games that
  fail validation ("Imported 5 chapters, 1 skipped: game 3 has an illegal move").

Data and security
- Use Server Components for reading and Server Actions for writing, with the normal server Supabase
  client so RLS applies. Never use the admin client for these screens.
- Set owner_id from the signed-in user on the server, never from form data. Validate every input on
  the server (lengths, ids, category exists). Keep chapter positions contiguous after reorder and delete.
- Revalidate the right paths after each change.
- In demo mode (NEXT_PUBLIC_DEMO_MODE is "true") hide the Delete buttons for studies, chapters and
  categories (the database blocks them anyway).
- Use the generated types from src/types/database.types.ts.

Rules
- Client Components only for dialogs, menus and the viewer. Keep data access in small server functions
  under src/lib/data/ so screens stay thin.
- Real <button> and <label> elements, visible focus, 44px touch targets, no new colors beyond
  docs/design/tokens.md. Match the PNGs for layout and spacing.

When done
- List the files you created and changed.
- Give me a checklist to test: create a category, create a study, add two chapters, import a PGN with
  three games (include one bad game), reorder, rename, delete a chapter, filter by category, the empty
  states, and opening /studies as a student account (it must redirect).
- Do not start the annotation editor.
```
