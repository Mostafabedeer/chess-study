# Coach: session mode

Coach only. Desktop first. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: session mode: `/session/[studyId]?student=[id]`
![Coach: session mode](../design/images/session-mode.png)
![Coach: session mode](../design/images/session-mode-engine-on.png)
Distraction-free. Top bar: "Session with {student}" and the study name, "Exit session". Responsive three-zone layout: chapter navigation on the left, a large board (up to 720px) in the center, and engine toggle (off by default) above the move list and private notes on the right. The left panel stretches to the available desktop height. Move navigation arrows are available on mobile and hidden on desktop; the board-flip control remains available at both sizes (in the side panel on desktop, below the board on mobile). With the engine on, show the top 3 lines (evaluation and up to eight moves on each single row). Never shown to students. On narrower screens, chapter navigation moves above the board and the move list and notes stack below.
