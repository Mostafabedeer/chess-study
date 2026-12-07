# States

![Loading and error states](../design/images/states-loading-error.png)

- Loading: skeleton cards (grey blocks) for lists.
- Error: banner at the top with the message and a "Try again" button, for example "Could not save your changes. Check your connection and try again."
- Route loading uses skeleton placeholders. Uncaught route errors use a "Try again" boundary; root-layout errors use a global fallback with the same recovery action. Unknown routes use the styled 404 page.

## Demo mode banner

Only when `NEXT_PUBLIC_DEMO_MODE=true`. A full-width strip at the top of every screen (36px, accent background, accent-text color): "Demo mode: sample data, resets every night" and a "Switch role" link on the right. On phones, shorten the text to "Demo mode" plus the link.

## Not decided yet

Students uploading their own games, students joining a live session from their own device, and public share links without an account.
