# Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation, design system, shell, dashboard (demo data) | **Done** |
| 2 | Supabase, auth, profiles, workspaces, protected routes | **Done in code** — awaiting a live Supabase project to verify end to end |
| 3 | Brand Studio + persistence | **Done in code** — needs `0002` applied and a live pass (see checklist) |
| 4 | Content Studio (Konva), templates, export | **Done in code** — needs `0003` applied and a live pass (see checklist) |
| 5 | AI: copywriter, usage tracking (campaign AI → Phase 6, image generation → later) | **Done in code** — needs `0004` applied, `OPENAI_API_KEY` set and a live pass |
| 6 | Campaign Planner | **Done in code** — needs `0006` applied and a live pass (see checklist) |
| 7 | Calendar & library | **Done in code** — needs `0005` applied and a live pass (see checklist) |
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

## Phase 5 test checklist (needs migration 0004 applied)
- **Without** `OPENAI_API_KEY` (signed in): `/copywriter` shows the *Sample mode* banner; captions/ideas come back labelled "Sample — not written by AI"; Rewrite explains it needs real AI; the usage bar does not move; samples have no "Save draft".
- **With** `OPENAI_API_KEY` set in Vercel and redeployed: banner is replaced by a usage bar; *Captions* returns 3 options in your brand voice and chosen language with hashtags; *Rewrite* applies each action (including translate); *Ideas* returns 6 ideas; each successful generation increments "AI text this month" in the sidebar and on the page.
- Check outputs don't invent prices/dates (they should use `[placeholders]` unless you provided them).
- **Copy** puts caption + hashtags on the clipboard; **Save draft** adds it to *Saved captions* (reload keeps it); delete removes it. Switching brand shows that brand's drafts.
- **Write captions** on an idea pre-fills the Captions form; **Design it** opens the editor.
- Failure paths: an invalid key shows "The AI provider rejected the server's API key… No credit was used" and the counter does not increase; 11 generations within a minute → "Wait a minute"; at the monthly limit → clear quota message.
- Viewer-role member: sees the page, cannot generate, save or delete. Second workspace can't see your drafts or usage.
- Public demo (no Supabase): always sample output, never calls OpenAI.

## Known limitations (Phase 5)
- Live generation was NOT exercised against OpenAI or a real Supabase project from the build environment: the database functions are covered by `test:rls` (97 checks), prompts/validation/provider error handling by unit tests with a mocked `fetch`, and the UI was driven in a real browser in sample mode only. The checklist is required before relying on it.
- Output quality depends on the model and on how complete the brand profile is; AI can still get details wrong — always review before posting.
- No streaming (a request returns when the full result is ready, up to 45 s), no per-user quota, no image generation, no AI inside the design editor yet, no campaign generation (Phase 6).
- Quota counts generations (not tokens); a refunded credit applies only to provider failures, not to unsatisfying results.
- Saved captions are drafts in `content_items`; they surface in the Content Library in Phase 7.
- Plan limits are constants in SQL until the plans table arrives in Phase 8. Quota windows use the UTC calendar month.

## Phase 7 test checklist (needs migration 0005 applied)
- `/calendar` with no data shows an empty month and "Nothing waiting" in the Unscheduled tray. Switch Month / Week / List; Previous / Today / Next; the URL changes and survives reload.
- **New** (and a day's **+**): create a Draft with no date (appears in the tray), a Ready piece with a date, and a Scheduled piece; scheduling without a date shows a clear message. Attach a saved design; its thumbnail shows in week/list views.
- **Drag** a chip to another day: it moves immediately, keeps its time, and is still there after reload. Drag a tray item onto a day: it becomes Scheduled. Dragging as a viewer is not possible.
- Open a piece → change title/date/status → Save; Delete asks for a second click.
- Brand filter: *active brand* vs *All brands*; platform and status filters narrow what's shown.
- Captions saved from the AI Copywriter appear in the tray and in Library → Captions; **Schedule** opens the dialog with the caption pre-filled.
- Library → Designs lists your designs (duplicate/delete work), Captions (copy, details), Images (your brand's assets). Search filters each tab.
- Overview → *Up next* shows your next scheduled/ready pieces for the active brand and the "Fill this week's schedule" step reflects them.
- Viewer-role member sees everything read-only; another workspace's data never appears.
- A phone-width screen shows the agenda list and no horizontal scroll.

## Known limitations (Phase 7)
- Live create/move/delete flows were NOT exercised against a real Supabase project from the build environment. The database rules are covered by `test:rls` (132 checks), date logic and validation by unit tests, and the UI was driven in a real browser in demo mode — including the drag-and-drop wiring (the server refused the move because demo isn't an account, and the UI reverted correctly). Treat the checklist as required.
- No automatic publishing, reminders or notifications; "Scheduled" is a plan, not a queue.
- Drag and drop uses the browser's native drag API: not available on touch screens (use the edit dialog) and not keyboard-operable (the edit dialog is the keyboard path).
- Month/week windows are loaded per navigation (with a one-day margin for time-zone differences); the unscheduled tray shows the 100 newest undated pieces; a month shows at most 500 pieces.
- No recurring items, multi-day events or multi-select. Campaign pieces are grouped on the campaign page, not visually on the calendar. No drag to resize or reorder within a day (pieces are ordered by time).
- Library images are read-only here (manage them in Brand Studio); no folders/tags yet.
- Time zones: dates are stored as UTC instants and shown in each viewer's local zone, so two teammates in different zones see the same moment at different clock times.

## Phase 6 test checklist (needs migration 0006 applied)
- `/campaigns` with no data shows the empty state for the active brand. **New campaign** needs a name; Build plan shows the piece count (e.g. 15 days × 3/week = 6).
- Without `OPENAI_API_KEY`: banner says "Starter plan (no AI)", captions empty, no credit used. With it: titles and captions are filled, usage in the sidebar goes up by 1; a provider failure shows a message and uses no credit.
- In the review step change a day, edit a title/caption, remove a piece; **Save campaign** lands on the campaign page showing those pieces.
- `/calendar` shows the pieces on the chosen days as Drafts; open one, mark it Ready: the campaign progress moves.
- Change the campaign status; delete with "keep pieces" (they stay on the calendar) and with "delete pieces".
- Viewer role: can browse, cannot create/delete. Another workspace's campaigns never appear. The 51st campaign is refused with a clear message.
- Overview → Campaigns lists your real campaigns and links to them.

## Known limitations (Phase 6)
- Live save and AI flows were NOT exercised against real Supabase/OpenAI from the build environment. Rules are covered by `test:rls` (132 checks), planning, merge, prompt and credit logic by unit tests, and the wizard was driven in a real browser in demo mode (starter plan, desktop and phone width). Treat the checklist as required.
- The AI only fills titles and captions; it does not choose days, platforms or count. No designs are generated or attached automatically.
- Pieces are edited in the calendar (no inline editor on the campaign page); regenerating a saved campaign isn't supported yet.
- Day offsets are applied in the saver's local time zone at 09:00.
- Language of AI output follows the account language setting (English or Spanish).
