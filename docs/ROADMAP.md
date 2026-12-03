# Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation, design system, shell, dashboard (demo data) | **Done** |
| 2 | Supabase, auth, profiles, workspaces, protected routes | **Done in code** — awaiting a live Supabase project to verify end to end |
| 3 | Brand Studio + persistence | |
| 4 | Content Studio (Konva), templates, export | |
| 5 | AI: copywriter, campaigns, images, usage tracking | |
| 6 | Campaign Planner | |
| 7 | Calendar & library | |
| 8 | Subscriptions & quotas | |
| 9 | Publishing, analytics, collaboration | |

## Schema (implemented in `supabase/migrations/0001_init.sql`)
`profiles`, `workspaces`, `workspace_members(role: owner|admin|editor|viewer)`, `brands`, `brand_assets`, `campaigns`, `designs(document jsonb)`, `content_items`, `ai_generations`, `usage_events` — all tenant tables keyed by `workspace_id` with RLS via membership checks; plan limits stored as data, not code. Types are hand-written; generate them with `supabase gen types` once a project exists.

## Known limitations (Phase 1)
- Dashboard content (brands, designs, campaigns, stats) is still sample data even when signed in; no AI, no payments.
- Live sign-up/login/onboarding/settings flows have NOT been exercised against a real Supabase project (none was reachable from the build environment). RLS and the SQL are verified with `npm run test:rls`; middleware, validation and failure paths were verified manually.
- One workspace per session (the oldest membership); no workspace switcher, invitations or member management yet.
- No password reset, OAuth or MFA yet.
- Language preference is stored but the UI is not translated yet.
- Modules other than Overview and Settings are informational placeholders labelled with their phase.
- Brand fonts are shown by name; previews use Inter/Fraunces until Brand Studio loads real fonts.
- Preview imagery is procedural SVG, not photography.
- Automated tests cover database security only (`test:rls`); no UI/e2e tests yet.

## Phase 1 test checklist
- `npm run lint && npm run typecheck && npm run build` pass.
- Overview renders for all three brands; switching persists across reload.
- Sidebar links reach every module page; active item highlights.
- Mobile (≤390px): drawer opens/closes (button, backdrop, Esc, navigation); no horizontal scroll.
- Keyboard: Tab order is logical; brand switcher works with ↑/↓/Esc; focus ring visible.
- "Demo data" pill explains sample content.

## Phase 2 test checklist (needs a Supabase project)
- Sign up → confirmation email → link lands on `/onboarding`; create workspace → Overview.
- Sign out; protected URLs redirect to `/login?next=…`; sign in returns to the original page.
- Settings: save name/language; owner can rename workspace; a viewer cannot.
- Second account cannot see the first account's workspace (check in the Table editor / API).
- Wrong password shows a generic error; `?next=//evil.com` stays on this site.
