# Build order

Build in this order, one working slice at a time. Test in the browser and commit after each slice.

1. Project setup, Supabase client, auth (login, forgot password, accept invite), profiles. Run migrations 0001 and 0002.
2. Board component (`react-chessboard` + `chess.js`), PGN viewer with move navigation.
3. Studies and chapters: list, create, editor (comments, arrows, variations), PGN import.
4. Categories, sharing and assignments, student "My studies" and viewer, last viewed.
5. Comments and replies, dashboard.
6. Session mode, Stockfish panel (coach only).
7. Games database: import, search, detail, add to study.
8. Settings, empty states, loading and error states.
9. Demo mode: second Supabase project, demo users and seed, "Try as coach" and "Try as student" buttons, demo banner and "Switch role", nightly reset, deploy the demo. See `docs/product/demo-mode.md`.
