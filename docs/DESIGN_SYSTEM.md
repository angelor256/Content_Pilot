# ContentPilot design system

**Direction:** a premium creative studio meets a calm productivity tool. Light, warm, editorial. Navy provides structure (sidebar, primary actions, one dark "AI" band); coral is reserved for emphasis (active indicator, key accents, italic name in the greeting). No decorative gradients.

## Tokens (`src/app/globals.css`, `@theme`)

| Role | Token | Value |
|---|---|---|
| Canvas | `canvas` | #F8F7F4 |
| Paper | `paper` | #FFFFFF |
| Sand / soft | `sand`, `sand-soft` | #EDE7DE / #F3EFE8 |
| Border | `line`, `line-strong` | #EAE7E1 / #D9D4CA |
| Navy | `navy` (+800/700/300) | #17243A |
| Coral | `coral`, `coral-soft`, `coral-tint` | #E58C80 … |
| Coral text | `coral-deep` | #B4503F (AA on light) |
| Text | `ink`, `ink-soft`, `ink-muted` | #17243A / #4A5468 / #6E6B65 |
| Warm gray | `stone` | #85827D — icons/decoration only (fails AA for small text) |

Semantic: `ok`, `warn` with `-tint` backgrounds.

## Typography
- **Interface:** Inter Variable.
- **Editorial moments:** Fraunces Variable (`font-display`) for page titles, section headings, numbers and campaign names. Italic coral-deep is used once per screen for personality.
- `.eyebrow`: 11px, uppercase, 0.14em tracking — labels above headings.

## Shape, depth, motion
- Radii: 4/6/10/14px (`--radius-xs…lg`); buttons 10px, panels 14px. Not everything is pill-rounded.
- Shadows: `shadow-soft` (resting), `shadow-lift` (hover/popover).
- Motion: 200–500ms ease-out, `animate-[var(--animate-rise|fade|pop)]`, staggered entrances via `.stagger` + `--i`. Everything is disabled under `prefers-reduced-motion`.

## Components
`ui/button` (primary, coral, secondary, ghost, onDark; sm/md/lg), `ui/badge` (+ `StatusBadge`), `ui/misc` (ProgressBar, PlatformMark, SparkBars, SectionHeader, Logo), `art/PostPreview` (brand-themed design previews with container-query typography).

## Layout & responsive
- ≥1024px: fixed 272px navy sidebar; content max 1320px.
- <1024px: sidebar becomes an off-canvas dialog drawer (Esc/backdrop/route change closes, body scroll locked).
- Dashboard: asymmetric 7/5 (8/4 on xl) split; editorial masonry for designs; layouts verified at 390, 820 and 1440px with no horizontal overflow.

## Accessibility
Skip link, semantic landmarks, labelled nav (`aria-current`), listbox keyboard support in the brand switcher (↑/↓/Esc), visible coral focus ring, AA text colors, `role="progressbar"`, chart data exposed via `figcaption`.

## Imagery strategy
Phase 1 uses procedural SVG scenes (`art/scenes.tsx`) so nothing depends on external URLs. They are stand-ins. Real flow (Phase 3/5): user uploads and AI images become independent assets in Supabase Storage, referenced by id from the design JSON.
