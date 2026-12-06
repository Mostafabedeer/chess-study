# Auth screens

Everyone (before sign-in). Data names refer to `supabase/migrations/0001_init.sql`.

### Login: `/login`

![Login](../design/images/login.png)
Email and password, "Sign in" button, "Forgot password?" link. Students get an invite link from their coach, so there is no sign-up link. After sign-in, coach goes to `/dashboard`, student to `/my-studies`.

**Demo deployment only** (`NEXT_PUBLIC_DEMO_MODE=true`): under the form, an "or" divider and two secondary buttons, "Try as coach" and "Try as student". Each calls a server action that signs in as the matching demo account and redirects like a normal sign-in. These buttons never exist on the private app. See `docs/product/demo-mode.md`.

### Forgot password: `/forgot-password`

![Forgot password](../design/images/forgot-password.png)
Email field, "Send reset link", "Back to sign in" link.

### Student: accept invite: `/accept-invite/[token]`

![Student: accept invite](../design/images/student-accept-invite.png)
Email is prefilled from `invites.email` (read-only). Student sets a password (8 characters or more) and taps "Create account". On success, mark `invites.accepted_at`, create the account on the server with the Supabase secret key, and go to `/my-studies`. Reject invites that are expired (`expires_at`) or already used (`accepted_at`), and require the email to match the invite.
