# Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation, design system, shell, dashboard (demo data) | **Done** |
| 2 | Supabase, auth, profiles, workspaces, protected routes | **Done in code** — awaiting a live Supabase project to verify end to end |
| 3 | Brand Studio + persistence | **Done in code** — needs `0002` applied and a live pass (see checklist) |
| 4 | Content Studio (Konva), templates, export | **Done in code** — needs `0003` applied and a live pass (see checklist) |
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

## Phase 3 test checklist (needs migration 0002 applied)
- Brand Studio with no brands shows "Create your first brand"; creating one lands in the editor.
- Edit name, industry, colors, typography, voice; live preview updates; **Save** shows "Brand saved"; reload keeps changes; bad input (e.g. website `javascript:x`) shows a field error.
- Upload a logo (PNG/JPG/WebP ≤ 5 MB): appears in the preview, sidebar avatar area/dashboard card. A 6 MB file or a PDF is rejected with a clear message.
- Asset library: upload several images with different types, filter tabs, delete one (two-step), "Use as logo" on a logo asset.
- Brand switcher lists real brands; "New brand" appears; 6th brand is refused.
- Dashboard shows the real brand with empty states (no fake designs/campaigns).
- Second account (other workspace) cannot see your brands or open your asset URLs. A viewer-role member sees the studio read-only and cannot delete.
- Only owner/admin sees "Delete brand"; deleting removes the brand and its files.

## Known limitations (Phase 3)
- Live Brand Studio flows were NOT exercised against a real Supabase project from the build environment (database rules are covered by `test:rls`; UI was verified in demo/read-only mode). Treat the checklist above as required before relying on it.
- Signed image URLs expire after 1 hour; a long-open tab may need a reload to show images again.
- Typography is a curated set of 6 self-hosted pairings, not arbitrary fonts.
- No image cropping/optimisation, no drag-to-reorder, no brand import.
- Brand deletion removes files first and the row second; an interrupted delete can leave orphaned files.

## Phase 4 test checklist (needs migration 0003 applied)
- `/templates`: filter by category, change format, open a preview, **Use this template** opens the editor with your brand's colors and fonts.
- Editor: add heading/subheading/body, a rectangle and a circle; double-click text to edit in place; drag, resize, rotate; change font/size/color/spacing; undo and redo each step; Delete removes the layer; Ctrl+D duplicates.
- Layers tab: reorder, lock (can't drag), hide; Canvas tab: switch to *Instagram story* with "Rearrange" and with "Leave"; undo restores the old size.
- Images tab (account with a saved brand): upload a PNG/JPG/WebP and place it; set fit to *Fill* and *Fit*; round the corners.
- **Save** (Ctrl+S): the URL changes to `/content-studio/<id>`; reload keeps everything including images; the design appears in Content Studio → *Your designs* and on the Overview (for its brand).
- Duplicate and delete (two-step) from the design card. Rename in the top bar and save again.
- Export PNG and JPG: the file has the exact canvas size (e.g. 1080 × 1920) and no selection handles.
- Viewer-role member: can open and export, Save is disabled; cannot duplicate/delete. A second workspace can't open your design URL (404).
- Leaving with unsaved changes asks for confirmation.

## Known limitations (Phase 4)
- Live save/load flows were NOT exercised against a real Supabase project from the build environment: database rules are covered by `test:rls` (75 checks), logic by unit tests, and the editor was driven in a real browser in demo mode only. Treat the checklist as required.
- Single selection only (no multi-select, group, or snapping/smart guides). No curved text, gradients, shadows, or cropping beyond Fill/Fit.
- Fonts are the 6 self-hosted families. Canvas text is measured with the browser's fonts, so a very slow font load can briefly show fallback text.
- Rotated layers can't be aligned to the canvas until rotation is 0°.
- Thumbnails are an approximation (HTML/CSS); line breaks can differ slightly from the editor/export, which is authoritative.
- Signed image URLs last 1 hour; a long-open editor may need a reload before exporting new images. Exporting images relies on Storage CORS (Supabase allows it by default).
- Carousel format is a single 4:5 slide; multi-slide carousels and AI-generated copy/images arrive in Phase 5+.
- Templates feature no stock photography; add your own images on top.
