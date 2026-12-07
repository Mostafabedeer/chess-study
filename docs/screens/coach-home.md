# Coach: home and settings

Coach only. Desktop first. Shared top navigation: Studies, Games, Students and Comments. On screens narrower than 1024px, these links and Settings are available from the compact, keyboard-operable mobile menu. Data names refer to `supabase/migrations/0001_init.sql`.

### Coach: dashboard: `/dashboard`
![Coach: dashboard](../design/images/dashboard.png)
Four count tiles: studies, students, games, new student comments. "Recent student comments" list (student, study and move, text). "Continue editing" card with "Open editor" and "Start a session".

### Settings: `/settings` (coach)
![Settings](../design/images/settings.png)
Profile (name, FIDE ID, email), new password, "Save changes", "Sign out". A student settings screen is not designed yet; reuse this one without the FIDE ID if needed. In demo mode, hide the password section and disable "Sign out" in favor of "Switch role".

The settings page also links to `/about` for third-party credits and licenses. The account name in the coach navigation opens settings.
