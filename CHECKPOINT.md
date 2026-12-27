# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T09:54:00Z`
**Status:** **Hard Highlights, Refined Day/Night Species Diffs, FAQ Anchors & Internal Mega Evolution Links COMPLETE, QA-VERIFIED & PUSHED**

## Repository Details
- **Local path:** `/home/antigravity/soulgold-atlas`
- **GitHub repository:** `https://github.com/itzShazo/soulgold-atlas` (public)
- **Branch:** `main`
- **Upstream data source:** `https://github.com/Eemeliri/soulgold` (`docs/version.json`: `v1.2.1`)

## Completed Milestones
1. **Phase 0** (`528ca30`, `1d43e59`, `8bae7bd`, `0b5ac29`) — scaffold, sync pipeline, verifier, 4,440 verified `public/` assets (`10.12 MiB`).
2. **Phase 1–3 UI** (`759895a`, `a8b1016`, `9c2ec96`, `68b5319`, `5a5d2ac`, `3d0764e`, `58a062c`) — PokéNav dark/light theme, map, Route Drawer, Bulbapedia species pages, Entity Detail Drawer, Nuzlocke Manager, `Cmd/Ctrl+K` search, all 8 reference views, QA fixes.
3. **Clean Map & Docked Side-by-Side Redesign** (`fa846cb`) — clean map (no text/dots/toggles), ambient Day/Night tint, docked hover preview sidebar, 3-column side-by-side workspace (`Map | Route | Detail`).
4. **Hard Highlights, Day/Night Precision & Guide Internal Links** (this commit):
   - **Hard toggle map highlights** (`src/components/RegionMapView.tsx`): toggling **Hard** dims non-Hard tiles and highlights all **21** areas with differing Hard-mode boss fights (19 on-map + `Nameless Cave` & `Title Defense` off-map) in crimson-rose with an info banner.
   - **Refined Day/Night species comparison** (`src/components/RegionMapView.tsx`, `src/components/RouteDrawer.tsx`): compares unique species sets instead of raw slot strings — excludes **Dragon's Den Cavern** (1% Super Rod slot swap between existing species) and accurately flags **Route 36** (`Growlithe` ↔ `Houndour`), **Tohjo Falls Cavern** (`Clauncher`/`Clawitzer` Day only), and **Dark Cave North Side** (`Ursaring` 15% Day ↔ `Wobbuffet` 15% Night).
   - **FAQ in-page anchor links fixed** (`src/components/ReferenceViews.tsx`): heading `id` slugs + `scroll-mt-28` + intercepted `#...` clicks smoothly scroll inside `#/guides` without triggering hash-router redirect to `#/map`.
   - **All 253 upstream `eemeliri.github.io/soulgold/*` guide links rewritten internally** (`src/components/ReferenceViews.tsx`): 230 `pokedex/` → `#/pokemon/<slug>`, 22 `items/` → internal `EntityDetailDrawer`, 1 `guides/` → inline guide switcher (0 missing slugs verified).
   - Verified `npm run typecheck`, `npm run build` (`160.08 kB` gzip JS), and browser QA (all 3 checks PASS).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
