# Live session screens

Roles: coach starts and leads, student joins and follows. Rules and events are in `docs/product/live-sessions.md`.

### Student: live session invitation (every student page)

![Student: live session invitation](../design/images/student-live-banner.png)

A banner under the top bar while the coach has an active session: green dot, "Your coach started a live session", coach name, study, "started N minutes ago", and a primary Join session button. The top bar shows a green LIVE pill. It appears and disappears in real time (no refresh). When the session ends it turns into a short "Session ended" message and then goes away.

### Student: live session `/live/[sessionId]`

![Student: live session, desktop](../design/images/student-live.png)
![Student: live session, phone](../design/images/student-live-phone.png)

Breadcrumbs "My studies / {study} / Live session", the title "Live session with {coach}", the LIVE pill, the chip "Following your coach" and the button "Look around by yourself" (it becomes "Back to coach" while looking around, with the text "Coach is on move N"). Left: session status (coach online, you connected, started N minutes ago) and the chapter list with the coach's chapter marked. Center: the read-only board following the coach, with the coach's arrows, circles and annotation badge. Right: the move list (the coach's current move ringed), the coach's comment, and "Ask your coach" (the existing comments feature). No engine anywhere. Phone: board sticky at the top, status chips above it, the rest scrolls. When the coach pauses sharing, the board dims with "Your coach paused sharing". When the session ends, a full page "Session ended" with a button to open the chapter normally.

### Student control (two-way)

![Student: live session, can move and draw](../design/images/student-live-control.png)
![Coach: student asks to move](../design/images/coach-session-live-request.png)

When allowed, the student's status row shows the badge "You can move and draw" and a hint bar ("Your coach gave you the board. Move a piece, or right-click to draw arrows and circles. Your coach sees everything you do."). When not allowed, the student sees an "Ask to move" button instead. On the coach side, the header gets a switch "Student can move", and a request appears as a notice in the top right of the session ("{student} asks to move the board", Allow and Not now).

### Coach: live session mode `/session/[studyId]?student=...&live=[sessionId]`

![Coach: live session mode](../design/images/coach-session-live.png)

The existing session mode plus, in the header: the LIVE pill and a timer, a chip "{student} connected" (or "waiting for {student}", "{student} is looking around"), the Sharing switch ("Sharing your board" on or off), a danger End session button and Exit (leave without ending). The board, drawing, engine and notes work as built. A banner on the coach dashboard and studies page, "Session in progress with {student}, Resume", appears while a session is active.
