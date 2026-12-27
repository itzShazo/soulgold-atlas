# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T09:10:00Z`
**Status:** **Phase 0 COMPLETE (pushed `0b5ac29`) | Phase 1 Step 2 COMPLETE (core theme, types, routing, data loader, Nuzlocke store)**

## Repository Details
- **Local path:** `/home/antigravity/soulgold-atlas`
- **GitHub repository:** `https://github.com/itzShazo/soulgold-atlas` (public)
- **Branch:** `main` (pushed through `0b5ac29`; local commits advancing Phase 1+)
- **Upstream data source:** `https://github.com/Eemeliri/soulgold` (`docs/version.json`: `v1.2.1`)
- **GitHub Pages note:** Workflow `52059396982` failed with HTTP 404 because Pages isn't enabled yet in repo settings (`Settings → Pages → Source: GitHub Actions`).

## Completed Milestones
1. **Phase 0** (`528ca30`, `1d43e59`, `8bae7bd`, `0b5ac29`) — Vite 6 + React 19 + TypeScript + Tailwind v4 scaffold, `scripts/sync-data.mjs`, `scripts/verify-data.mjs`, 4,440 verified `public/` assets (`10.12 MiB`), pushed to `origin/main`.
2. **Phase 1 — Core Foundation** (this commit):
   - Installed `lucide-react`
   - Updated `index.html` (theme bootstrap script + `Silkscreen`, `IBM Plex Sans`, `JetBrains Mono`)
   - Updated `src/index.css` (PokéNav dark teal-slate default + warm retro light theme, pixel bevel utilities, scanline bezel, animations)
   - Extended `src/lib/types.ts` with full interfaces for moves, abilities, items, machines, species-details, species-meta, frontier, and guides
   - Created `src/lib/format.ts` (type/category colors & sprite paths including `TYPE_FIGHTING → fight.png`, prettifiers, stat colors, spread formatters)
   - Created `src/lib/router.ts` (zero-dependency hash router with deep-link URL builders)
   - Created `src/lib/data.ts` (cached async loader, reverse lookups, entity resolvers, upstream version check)
   - Created `src/lib/ui-state.tsx` (theme, global `Normal/Hard` & `Day/Night`, `Cmd/Ctrl+K` palette toggle, entity detail drawer state)
   - Created `src/lib/nuzlocke.tsx` (multi-profile `localStorage` run manager, dupes clause, `Alive/Boxed/Dead`, defeated trainers `${constant}:${difficulty}`, badges, auto-calculated Gym level caps, Oak's Dex checklist, JSON import/export)
   - Verified `npm run typecheck` exits `0`.

## Exact Next Step
Build **Phase 1 UI components**:
- Shared UI badges (`src/components/Badges.tsx`: TypeBadge, CategoryBadge, PokemonSprite, ItemIcon, DupesBadge, StatusDot)
- Top PokéNav shell & nav bar (`src/components/AppShell.tsx`)
- Interactive 28×15 pixel-art region map + hover tooltip + Highlight Pokémon search + Off-Map dock (`src/components/RegionMapView.tsx`)
- Carry-forward fixes included: snap `MAPSEC_DARK_CAVE` label to a member cell `(15,5)` instead of `(16.5,5.5)` gap; support `MAPSEC_SPEAR_PILLAR` hitbox cleanly.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
