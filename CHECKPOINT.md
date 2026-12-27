# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T10:17:45Z`
**Status:** **Light Mode Map Bezel, Starter Picker, Audited 150-Slot Ordered Encounter Log & Static/Special Encounters COMPLETE, QA-VERIFIED & PUSHED**

## Repository Details
- **Local path:** `/home/antigravity/soulgold-atlas`
- **GitHub repository:** `https://github.com/itzShazo/soulgold-atlas` (public)
- **Branch:** `main`
- **Upstream data source:** `https://github.com/Eemeliri/soulgold` (`docs/version.json`: `v1.2.1`)

## Completed Milestones
1. **Phase 0** (`528ca30`, `1d43e59`, `8bae7bd`, `0b5ac29`) — scaffold, sync pipeline, verifier, 4,440 verified `public/` assets (`10.12 MiB`).
2. **Phase 1–3 UI** (`759895a`, `a8b1016`, `9c2ec96`, `68b5319`, `5a5d2ac`, `3d0764e`, `58a062c`) — PokéNav dark/light theme, map, Route Drawer, Bulbapedia species pages, Entity Detail Drawer, Nuzlocke Manager, `Cmd/Ctrl+K` search, all 8 reference views, QA fixes.
3. **Clean Map & Docked Side-by-Side Redesign** (`fa846cb`) — clean map (no text/dots/toggles), ambient Day/Night tint, docked hover preview sidebar, 3-column side-by-side workspace.
4. **Hard Highlights, Day/Night Precision & Guide Internal Links** (`eecaef7`) — Hard-mode crimson map highlights across 21 areas, unique-species Day/Night detection (`Route 36`, `Dark Cave North Side`, `Tohjo Falls`), fixed FAQ in-page anchors, all 253 upstream guide links rewritten internally.
5. **Toolbar Alignment, Unified Hover→Click Transition & Trainers Encounter Path Sort** (`aee1483`) — truncated toolbar inside left column, seamless unified sidebar (`0px` shift), canonical 93-location Trainers Encounter Path sort.
6. **Light Bezel, Starter Picker, Ordered Encounter Log & Static/Special Encounters** (this commit):
   - **Light-mode map bezel fixed** (`src/index.css`, `src/components/RegionMapView.tsx`): warm parchment-brass frame (`#e1d8c0`), dark ink headers (`--sg-map-header-text`, `--sg-map-header-muted`), theme-aware `DAY`/`NIGHT` pills and inset shadows.
   - **Starter Pokémon Picker** (`src/components/NuzlockeManagerView.tsx`): clear Chikorita / Cyndaquil / Totodile cards with nickname, Alive/Boxed/Dead toggle, and Reset; automatically logs `SPECIAL_STARTER_NEW_BARK`, marks Oak's Dex, and updates Team/Box/Graveyard + Dupes Clause.
   - **Audited 150-slot Ordered Encounter Log** (`src/lib/progression.ts`, `src/components/NuzlockeManagerView.tsx`): covers **all 132 wild `encounters.json` maps** (0 missing, 0 extra, 0 duplicates, 0 invalid `regionId`s) **+ 1 starter + 17 key gift/trade slots** in exact playthrough order (`#1 New Bark Town (Starter)` → `#2 New Bark Town (Surf/Fish)` → `#3 Route 29` → `#4 Cherrygrove City` → `#5 Cherrygrove Choice Gift` → `#6 Route 30` → … → Postgame), with `#`, kind badge, inline `Guide` link, and `Map →` link.
   - **Static Legendaries, Mythicals, Gifts & Trades** (`src/lib/special-encounters.ts`, `src/components/RegionMapView.tsx`, `src/components/RouteDrawer.tsx`, `src/components/ReferenceViews.tsx`): 64 verified entries (fixed `omanyte` → `kabuto` fossil slug; 0 invalid slugs/constants/regionIds) surfaced in map hover sidebar + Route Panel `Encounters` tab (included in tab count badge), hyperlinked to `#/pokemon/<slug>` AND directly to exact unlock conditions via `#/guides?doc=...&section=...`.
   - Verified `npm run typecheck`, `npm run build` (`171.76 kB` gzip JS), `guides.json` HTTP `200`, and browser QA (warm parchment light bezel screenshot inspected, Celebi card & link verified, Cyndaquil starter picker + `#1–#6` log order verified).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
