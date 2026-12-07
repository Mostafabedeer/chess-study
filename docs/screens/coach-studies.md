# Coach: studies

Coach only. Desktop first. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: studies: `/studies`
![Coach: studies](../design/images/studies.png)
Title "Studies", "+ New study" button. Category filter chips: All plus every row of `categories`. Card grid: category label, title, "N chapters, N students". Click opens the study's chapter list at `/studies/[id]`; choosing a chapter opens it in the editor. Empty state: "No studies yet" with a "New study" button.

### Coach: chapter selection: `/studies/[id]`
Show the study header actions (edit details, delete, session mode, share) and the chapter manager (ordered chapter list, add chapter, import PGN). Clicking a chapter opens it in the editor. Include a link back to Studies.

### Dialog: new study
![Dialog: new study](../design/images/new-study.png)
Title, description, category (select from `categories`). "Cancel" and "Create study".

### Dialog: manage categories
![Dialog: manage categories](../design/images/manage-categories.png)
Open from the studies screen. List of categories with drag to reorder (`position`), Rename and Delete, and an input with "Add".

### Coach: study editor: `/studies/[id]/edit`
![Coach: study editor](../design/images/study-editor.png)
Focused editor for the selected chapter; study actions and chapter management are on `/studies/[id]`.
Board (up to 720px) with move navigation buttons (first, previous, next, last) and keyboard arrows (left and right for moves, up and down for variations). Move buttons sit in the toolbar on wide screens and below the board on narrower screens. The editor toolbar also offers Session mode for the selected chapter.
Right: annotation tools (arrow, highlight, symbol), engine row "Hidden from students", move list with variations, and comment box for the selected move. The board and tools remain side by side on wide screens and stack on narrower screens.

### Dialog: share study
![Dialog: share study](../design/images/share-study.png)
Search students, "Select all", checkbox list (already assigned are ticked), "Notify students by email" option, "Share with N students" button. Writes `assignments`.
