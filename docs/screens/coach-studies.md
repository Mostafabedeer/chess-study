# Coach: studies

Coach only. Desktop first. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: studies: `/studies`
![Coach: studies](../design/images/studies.png)
Title "Studies", "+ New study" button. Category filter chips: All plus every row of `categories`. Card grid: category label, title, "N chapters, N students". Click opens the editor. Empty state: "No studies yet" with a "New study" button.

### Dialog: new study
![Dialog: new study](../design/images/new-study.png)
Title, description, category (select from `categories`). "Cancel" and "Create study".

### Dialog: manage categories
![Dialog: manage categories](../design/images/manage-categories.png)
Open from the studies screen. List of categories with drag to reorder (`position`), Rename and Delete, and an input with "Add".

### Coach: study editor: `/studies/[id]/edit`
![Coach: study editor](../design/images/study-editor.png)
Top bar: breadcrumb "Studies / title", "Session mode" button, "Share with students" button.
Left (240px): chapters list (`chapters` by `position`) with drag-to-reorder handles, "+ Add chapter", "Import PGN".
Center: board (560px) with move navigation buttons (first, previous, next, last) and keyboard arrows (left and right for moves, up to the starting position, down to the last move).
Right (360px): annotation tools (arrow, highlight, symbol), move list with variations, comment box for the selected move, engine row "Hidden from students".

### Dialog: share study
![Dialog: share study](../design/images/share-study.png)
Search students, "Select all", checkbox list (already assigned are ticked), "Notify students by email" option, "Share with N students" button. Writes `assignments`.
