# Live session screens

Roles: coach starts and leads, student joins and follows. Rules and events are in `docs/product/live-sessions.md`.

### Student: live session invitation (every student page)

![Student: live session invitation](../design/images/student-live-banner.png)

A banner under the top bar while the coach has an active session: green dot, "Your coach started a live session", coach name, study, "started N minutes ago", and a primary Join session button. The top bar shows a green LIVE pill. It appears and disappears in real time (no refresh). When the session ends it turns into a short "Session ended" message and then goes away.

### Student: live session `/live/[sessionId]`

![Student: live session, desktop](../design/images/student-live.png)
![Student: live session, phone](../design/images/student-live-phone.png)

Breadcrumbs "My studies / {study} / Live session", the title "Live session with {coach}", the LIVE pill, the chip "Following your coach" and the button "Look around by yourself" (it becomes "Back to coach" while looking around, with the text "Coach is on move N"). Left: session status (coach online, you connected, started N minutes ago) and the chapter list with the coach's chapter marked. Center: the read-only board following the coach, with the coach's arrows, circles and annotation badge. Right: the move list (the coach's current move ringed), the coach's comment, and "Ask your coach" (the existing comments feature). No engine anywhere. Phone: board sticky at the top, status chips above it, the rest scrolls. When the coach pauses sharing, the board dims with "Your coach paused sharing". When the session ends, a full page "Session ended" with a button to open the chapter normally.

### Coach: live session mode `/session/[studyId]?student=...&live=[sessionId]`

![Coach: live session mode](../design/images/coach-session-live.png)

The existing session mode plus, in the header: the LIVE pill and a timer, a chip "{student} connected" (or "waiting for {student}", "{student} is looking around"), the Sharing switch ("Sharing your board" on or off), a danger End session button and Exit (leave without ending). The board, drawing, engine and notes work as built. A banner on the coach dashboard and studies page, "Session in progress with {student}, Resume", appears while a session is active.
