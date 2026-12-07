# Student screens

Students only. Responsive: every student screen has a phone layout and a desktop layout (students may use a phone, laptop or computer). Build one responsive page per route that switches layout at about 1024px. No engine anywhere. Data names refer to `supabase/migrations/0001_init.sql`.

On screens narrower than 1024px, the student header collapses to a compact
mobile menu containing My studies, Settings, and the available account action.

### Student: my studies: `/my-studies`
![Student: my studies, phone](../design/images/my-studies-phone.png)
![Student: my studies, desktop](../design/images/my-studies-desktop.png)
![Student: my studies](../design/images/my-studies-empty.png)
Title "My studies", category chips, cards with category, title, "N chapters" and when it was updated. Clicking a study opens its chapter list at `/my-studies/[id]/chapters`; clicking a chapter opens it in the study viewer. Empty state: "No studies yet. Your coach has not shared a study with you."

**Layouts.** Phone: single column, category chips scroll sideways, cards stacked. Desktop: top bar (ChessStudy, My studies, Student label, Settings), page title, category chips in a row, a 3-column card grid. Each card also shows "Last viewed 2 days ago" or "New".

### Student settings: `/settings`

The shared settings screen includes name and read-only email, but no FIDE ID. Students can change their password (minimum 8 characters) and sign out. Demo users cannot change passwords or sign out directly; they can switch roles.

### Student: chapter selection: `/my-studies/[id]/chapters`
Show the study title and its assigned chapters in position order. Clicking a chapter opens the viewer at `/my-studies/[id]?chapter=[chapterId]`. Include a link back to My studies.

### Student: study viewer: `/my-studies/[id]`
![Student: study viewer, phone](../design/images/student-viewer-phone.png)
![Student: study viewer, desktop](../design/images/student-viewer-desktop.png)
Header with study and chapter titles, full-width board, big "Prev" and "Next" buttons, the coach's comment for the current move, the coach's reply (labelled "Coach reply") when there is one, and an input "Ask your coach about this move" with "Send". No engine. Call `mark_study_viewed(study_id)` when opened. Show a chapter switcher.

**Layouts.** Phone: header, full-width board, big Prev and Next buttons, then the coach comment, reply and the ask box stacked below. Desktop: three columns. Left (260px): study title and chapter list. Center: board (up to 640px with the blue frame) and Prev and Next buttons. Right: move list, the coach's comment for the move, the coach reply, and the ask box. Keyboard: left and right arrows move through the moves.
