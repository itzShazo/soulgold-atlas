# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T10:04:15Z`
**Status:** **Truncated Map Toolbar, Seamless Hover→Click Unified Sidebar & Trainers Encounter-Path Sort COMPLETE, QA-VERIFIED & PUSHED**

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
5. **Toolbar Alignment, Unified Hover→Click Transition & Trainers Encounter Path Sort** (this commit):
   - Moved map toolbar, banners, clean 28×15 map, and Off-Map dock into the left column (`flex-1 min-w-0`) so the bar above the map never hovers above the right sidebar (`src/components/RegionMapView.tsx`, `src/App.tsx`).
   - Added `embedded` mode to `src/components/RouteDrawer.tsx` and `.animate-panel-fade` in `src/index.css` so idle preview, hover preview, and clicked `RouteDrawer` share the exact same sticky right-hand frame (`left: 822, top: 98, width: 430, height: 598`, **`0px` layout shift** verified in browser).
   - Added canonical 93-location **`ENCOUNTER_PATH_ORDER`** to `TrainersView` in `src/components/ReferenceViews.tsx` with a sort dropdown defaulting to **`Encounter Path`** (plus `Level (Low → High)`, `Level (High → Low)`, `Name (A → Z)`), numbered section headers (`#1 New Bark Town`, `#2 Cherrygrove City`, …), and removed the 150-trainer truncation so all 441 entries render.
   - Verified `npm run typecheck`, `npm run build` (`161.29 kB` gzip JS), and browser QA (both checks PASS + screenshot inspected).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
