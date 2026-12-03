# Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation, design system, shell, dashboard (demo data) | **Done** |
| 2 | Supabase, auth, profiles, workspaces, protected routes | Next |
| 3 | Brand Studio + persistence | |
| 4 | Content Studio (Konva), templates, export | |
| 5 | AI: copywriter, campaigns, images, usage tracking | |
| 6 | Campaign Planner | |
| 7 | Calendar & library | |
| 8 | Subscriptions & quotas | |
| 9 | Publishing, analytics, collaboration | |

## Planned schema (Phase 2)
`profiles`, `workspaces`, `workspace_members(role: owner|admin|editor|viewer)`, `brands`, `brand_assets`, `campaigns`, `designs(document jsonb)`, `content_items`, `ai_generations`, `usage_events` — all tenant tables keyed by `workspace_id` with RLS via membership checks; plan limits stored as data, not code. Full SQL migrations will land in `supabase/migrations`.

## Known limitations (Phase 1)
- All data is demo; no auth, no persistence, no AI, no payments.
- Modules other than Overview are informational placeholders labelled with their phase.
- UI is English only; i18n (EN/ES) scaffolding arrives with Phase 2 (user language preference).
- Brand fonts are shown by name; previews use Inter/Fraunces until Brand Studio loads real fonts.
- Preview imagery is procedural SVG, not photography.
- No automated tests yet.

## Phase 1 test checklist
- `npm run lint && npm run typecheck && npm run build` pass.
- Overview renders for all three brands; switching persists across reload.
- Sidebar links reach every module page; active item highlights.
- Mobile (≤390px): drawer opens/closes (button, backdrop, Esc, navigation); no horizontal scroll.
- Keyboard: Tab order is logical; brand switcher works with ↑/↓/Esc; focus ring visible.
- "Demo data" pill explains sample content.
