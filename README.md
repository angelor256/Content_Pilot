# ContentPilot

> Your brand. Your creativity. Powered by AI.

All-in-one AI marketing platform for small businesses: brand memory, visual content studio, AI copywriter, campaign planner, calendar and library.

**Status: Phase 1 — Foundation & visual design.** The app shell, design system and Overview dashboard are built and run on **demo data**. Nothing is persisted and no AI/Supabase calls are made yet.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`.
Requires Node 20+ (developed on Node 22). No environment variables are needed for Phase 1; see `.env.example` for what later phases will use.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · lucide-react. Fonts (Inter, Fraunces) are self-hosted via Fontsource — no external requests. Planned: Supabase (Postgres, Auth, Storage, RLS), Konva.js editor, OpenAI behind a provider abstraction (server-side only).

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
    types.ts            Domain types mirroring the planned schema
    nav.ts, modules.ts  Navigation + roadmap copy
docs/DESIGN_SYSTEM.md   Tokens, typography, components, responsive rules
docs/ROADMAP.md         Phases, planned schema, known limitations
```

## Demo vs. real data

`src/lib/demo/data.ts` holds all sample brands (Maison Aurea, Café Tilarán, Pulso Studio), designs, campaigns and numbers. The UI marks this with a persistent **Demo data** pill and a **Demo** tag on the plan card. The only thing stored in the browser is the *selected brand* (`localStorage`), a UI preference — not workspace data.

## Testing (Phase 1)

No automated tests yet. Manual checklist: see `docs/ROADMAP.md#phase-1-test-checklist`. `npm run lint`, `npm run typecheck` and `npm run build` must pass.

## Known limitations

See `docs/ROADMAP.md`.

## Deploy to GitHub Pages
`.github/workflows/pages.yml` builds a static export and publishes it. One-time setup: repo **Settings → Pages → Source: GitHub Actions**. Site: `https://<user>.github.io/Content_Pilot/`. Static export is temporary (Phase 1 only); Phase 2 moves to Vercel.
