# ContentPilot

> Your brand. Your creativity. Powered by AI.

All-in-one AI marketing platform for small businesses: brand memory, visual content studio, AI copywriter, campaign planner, calendar and library.

**Status: Phase 3 — Brand Studio.** Signed-in users create and edit real, persisted brands (identity, colors, typography, voice) and upload brand assets to a private Storage bucket; the dashboard shows their own brands. **Designs, campaigns, calendar and AI suggestions are still sample data / placeholders** (Phase 4+). With no Supabase variables set, the app runs in **demo mode** (no login, sample data) exactly like Phase 1.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`.
Requires Node 20+ (developed on Node 22). No environment variables are needed for Phase 1; see `.env.example` for what later phases will use.

## Stack

Next.js 15 (App Router, middleware, Server Actions) · React 19 · TypeScript (strict) · Tailwind CSS 4 · lucide-react. Fonts (Inter, Fraunces) are self-hosted via Fontsource — no external requests. Supabase (Postgres, Auth, RLS) via `@supabase/ssr`, zod for validation. Planned: Storage, Konva.js editor, OpenAI behind a provider abstraction (server-side only).

## Structure

```
src/
  app/(app)/            App shell routes: Overview + one route per module
  components/
    art/                Procedural SVG scenes + PostPreview (placeholder imagery)
    dashboard/          Overview widgets
    modules/            Honest "coming in Phase N" pages
    shell/              Sidebar, brand switcher, mobile drawer, demo pill
    ui/                 Button, Badge, ProgressBar, SparkBars, Logo…
  lib/
    data/repository.ts  ONLY entry point for data (demo now, Supabase later)
    demo/data.ts        Fictional sample data — never import from components
    auth/               Server actions, zod validation, session resolver
    supabase/           Config, server client, middleware session refresh
    types.ts            Domain types mirroring the planned schema
    nav.ts, modules.ts  Navigation + roadmap copy
docs/DESIGN_SYSTEM.md   Tokens, typography, components, responsive rules
docs/ROADMAP.md         Phases, planned schema, known limitations
```

## Demo vs. real data

`src/lib/demo/data.ts` holds all sample brands (Maison Aurea, Café Tilarán, Pulso Studio), designs, campaigns and numbers. The UI marks this with a persistent **Demo data** pill and a **Demo** tag on the plan card. The only thing stored in the browser is the *selected brand* (`localStorage`), a UI preference — not workspace data.

## Testing (Phase 1)



## Known limitations

See `docs/ROADMAP.md`.

## Connect Supabase (enables real accounts)

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the schema: run `supabase/migrations/0001_init.sql`, then `0002_brand_studio.sql`, then `0003_content_studio.sql`, **then** `0004_ai_usage.sql` in the SQL editor — each in its own new query, in order, each only once (or `supabase db push` with the CLI). 0002 adds brand fields, limits and the private `brand-assets` bucket; 0003 adds design guard-rails (formats, size caps, 500 designs per workspace); 0004 adds AI usage tracking (quota, rate limit, history) and caps on saved captions; 0005 adds content titles and date rules for the calendar; 0006 (run it last, in its own new query) adds campaign fields and limits and lets the AI credit system count campaign plans.
3. **Authentication → URL configuration:** set *Site URL* to your deployed URL (and `http://localhost:3000` for dev) and add `<site>/auth/callback` to *Redirect URLs*.
4. Copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API). On Vercel set the same variables, then redeploy (they are inlined at build time).
5. `npm run dev` → `/signup` → confirm email → `/onboarding` creates your workspace.

The **service-role key is not used by the app** in this phase; do not add it to client code or any `NEXT_PUBLIC_` variable.

### How access control works
- `middleware.ts` verifies the user with Supabase (`getUser`) on every request and redirects anonymous users to `/login`. If Supabase is unreachable it fails closed.
- Every table has RLS. Access is decided by `workspace_members` (roles: owner, admin, editor, viewer). Composite foreign keys `(id, workspace_id)` stop rows from referencing another tenant's records.
- Clients cannot insert workspaces or memberships, change `plan`, or write `usage_events` / `ai_generations`. Workspaces are created only via the `create_workspace()` database function, which makes the caller the owner atomically.
- Redirect targets (`?next=`) are restricted to same-site paths.

## Tests
```bash
npm run test        # unit + database security tests
npm run test:unit   # validation, color, mapping, design document, templates, undo/redo and AI prompt/provider logic and calendar dates
npm run test:rls    # runs all migrations on an in-memory Postgres and checks 132 security rules (incl. Storage, designs, AI usage, the calendar and campaigns)
npm run lint && npm run typecheck && npm run build
```
`test:rls` stubs Supabase's `auth` and `storage` schemas, so it validates the SQL and policies, not Supabase Auth/Storage services themselves.

## Hosting
Deploy on Vercel (import the repo; set the env vars above). Without env vars a deployment serves the demo. The Phase 1 GitHub Pages workflow was removed because auth needs a server; the last published Pages build stays up but will not update.

## Brand Studio (Phase 3)
- **Data:** `brands` holds identity, colors (`primary/secondary/accent/extra`), typography (curated pairing), voice traits, style and links. Surface/ink tones are derived from your three colors.
- **Assets:** images go **directly from the browser to the private `brand-assets` bucket** (`<workspace_id>/<brand_id>/<uuid>.<ext>`), then a server action records them. Storage RLS: members read, owner/admin/editor upload/delete. PNG/JPG/WebP only, 5 MB max (SVG is excluded on purpose — it can carry scripts). Images are shown through 1-hour signed URLs.
- **Permissions:** editors can create/edit brands and assets; only owners/admins can delete a brand (enforced by RLS, not just the UI). Viewers get a read-only studio.
- **Limits (temporary, until plans in Phase 8):** 5 brands per workspace, 100 assets per brand.

## Content Studio (Phase 4)
- **Editor:** full-screen Konva canvas at `/content-studio/new` (new) and `/content-studio/<id>` (saved). Text (double-click to edit in place), rectangles, circles and images from the brand library; drag, resize, rotate; properties panel (font, size, color, spacing, opacity, position); layers panel (reorder, lock, hide); align to canvas; duplicate/delete; undo/redo (Ctrl+Z / Ctrl+Shift+Z); zoom; canvas size presets or custom (resizing can rearrange layers proportionally); background color; export **PNG/JPG at the real pixel size**.
- **Formats:** Instagram post 1080×1080, story 1080×1920, carousel slide 1080×1350, Facebook post 1200×630, custom (100–4096 px).
- **Templates:** 13 layouts at `/templates`, generated from the active brand's colors and fonts, with editable sample copy by industry. Everything stays editable text and shapes — nothing is a flattened image.
- **Data:** `designs.document` is validated JSON (`src/lib/studio/document.ts`, zod): ≤ 80 layers, ≤ 500 KB, fonts limited to the 6 self-hosted families. Images are stored as Storage *paths* (never URLs) and signed at load time; the server rejects any path outside the caller's workspace folder. Thumbnails are rendered from the JSON with plain HTML/CSS, so no preview files are stored.
- **Permissions:** owner/admin/editor save and delete; viewers can open the editor and export but can't save (enforced by RLS, not only the UI). Demo mode can explore and export but cannot save.
- **Keyboard:** Del delete · Ctrl/Cmd+D duplicate · Ctrl/Cmd+S save · arrows nudge (Shift = 10 px) · Esc deselect.

## AI Copywriter (Phase 5)
- **What it does:** `/copywriter` writes **captions** (3 options + hashtags, Instagram/Facebook, length/emoji/CTA controls), **rewrites** your own text (shorter, warmer, formal, fix, translate) and proposes **content ideas**, in English or Spanish, using the active brand's profile (voice, audience, products, notes). Results can be copied; captions can be saved as drafts (`content_items`).
- **Connect OpenAI:** add `OPENAI_API_KEY` (and optionally `OPENAI_TEXT_MODEL`, default `gpt-4o-mini`; it must support JSON-schema structured output) as a **server-only** environment variable. On Vercel: Project → Settings → Environment Variables → add `OPENAI_API_KEY` (do **not** use a `NEXT_PUBLIC_` name; marking it *Sensitive* is fine), then redeploy. The key is only read in server actions and never sent to the browser.
- **Sample mode (honest fallback):** with no key — and **always in the public no-login demo**, so visitors can't spend your key — the Copywriter returns template-based samples labelled *"Sample — not written by AI"*. They never use credits. Rewrite is unavailable in sample mode because it can't be faked.
- **Safety & cost control:** the brand is loaded server-side by id (never trusted from the client); only public brand-profile fields are sent to the provider (no email, name or account data); user text is fenced as data and the model is told never to invent prices, discounts or facts (it uses `[placeholders]`); output is schema-validated and hashtags sanitised; React renders it as plain text. Credits are **reserved atomically in the database before** the provider call (role check, monthly quota, 10/minute rate limit) and **given back** if the provider fails. Writes to `usage_events`/`ai_generations` go through `SECURITY DEFINER` functions, so the service-role key is still never used.
- **Limits (placeholders until plans in Phase 8):** Free 30 · Creator 300 · Business 1,000 · Business Plus 3,000 generations per month; 2,000 saved items per workspace. Usage shows in the sidebar and on the Copywriter page.

## Campaign Planner (Phase 6)
- **Campaigns** (`/campaigns`): list for the active brand with status, progress (pieces ready/scheduled ÷ total) and dates. **New campaign** (`/campaigns/new`) is a short brief: name, optional idea and audience, objective, duration (7/15/30 days), posts per week, platforms, start date.
- **How the plan is built:** the structure (how many posts, on which days, on which platform) is always computed by code, so dates are always right. With `OPENAI_API_KEY` set and a signed-in account, the AI then writes a title and caption for every slot (1 credit, same quota and rules as the Copywriter, credit returned if it fails). Without it you get a clearly labelled **Starter plan (no AI)**: neutral themes per objective and empty captions.
- **Review before saving:** every piece's day, title and caption is editable and removable. Saving creates the campaign and its pieces as **Draft** items with a date (09:00 your time) that appear on the calendar, linked to the campaign.
- **Campaign page** (`/campaigns/[id]`): progress, every piece with its date and status, link to the calendar to edit a piece, status (Draft / Planned / Active / Completed), delete (keep or delete the pieces; published pieces are always kept).
- Limits: 50 campaigns per workspace, 120 pieces per campaign, 120-day span. Planning only: nothing is published.
- **Demo mode:** campaigns shown are fictional samples; you can try the wizard (starter plan), but saving needs an account.

## Content Calendar & Library (Phase 7)
- **Calendar** (`/calendar`): month, week and list views (Monday-first, your local time zone), driven by the URL (`?view=week&d=2026-12-04`). Filter by brand (active or all), platform and status. Click a day's **+** or **New** to plan a piece (title, brand, platform, date/time, status, caption, attached design); click any piece to edit or delete it. **Drag a piece onto another day** to move it (it keeps its time of day); drag an unscheduled piece from the tray to schedule it. On touch devices drag isn't available — open the piece and pick a date. Small screens show an agenda list instead of the grid.
- **Planning only:** ContentPilot does not post to Instagram/Facebook. Statuses are Draft → Ready → Scheduled; the database rejects a scheduled piece without a date.
- **Library** (`/library`): tabs for **Designs** (open, duplicate, delete), **Captions** (everything saved from the AI Copywriter or the calendar — copy, schedule, edit) and **Images** (brand assets). Search, filter by brand and sort.
- **Overview:** "Up next" shows your real upcoming pieces for the active brand.
- **Permissions:** owner/admin/editor create, move and delete (RLS-enforced); viewers can browse but not change anything. The server reloads only your workspace's rows; designs and brands attached to a piece must belong to the same workspace (composite foreign keys).
- **Demo mode:** the calendar and library show clearly-labelled, read-only fictional samples.
