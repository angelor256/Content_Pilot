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
2. Apply the schema: run `supabase/migrations/0001_init.sql`, **then** `0002_brand_studio.sql` in the SQL editor (or `supabase db push` with the CLI). 0002 adds brand fields, limits and the private `brand-assets` bucket.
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
npm run test:unit   # validation, color and mapping logic
npm run test:rls    # runs both migrations on an in-memory Postgres and checks 61 security rules (incl. Storage)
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
