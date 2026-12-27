# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T10:33:45Z`
**Status:** **UI Copy Cleanup, 9-Starter Picker & Static/Special Pokémon Map Search COMPLETE, QA-VERIFIED & PUSHED**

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
6. **Light Bezel, Starter Picker, Ordered Encounter Log & Static/Special Encounters** (`7ee635a`) — warm parchment light-mode bezel, starter picker, audited 150-slot progression log, initial 64 special encounters.
7. **Copy Cleanup, 9-Starter Picker & Static/Special Pokémon Map Search** (this commit):
   - **Minimal UI copy** (`src/components/RegionMapView.tsx`, `src/components/NuzlockeManagerView.tsx`, `src/components/ReferenceViews.tsx`, `src/components/VersionBadge.tsx`): removed verbose/tutorial descriptions in the default `Area Preview` sidebar (`Select or hover an area.`), hover footer (`Click to pin`), map header, off-grid dock, Hard banner, Nuzlocke header/starter/log subtitles, reference view subtitles, and version tooltip.
   - **All 9 Soul Gold Starters** (`src/lib/special-encounters.ts`, `src/components/NuzlockeManagerView.tsx`): expanded from 3 to the exact 9 verified from upstream `src/ui_birch_case.c` (Chespin/Fennekin/Froakie, Chikorita/Cyndaquil/Totodile, Sprigatito/Torchic/Popplio) in a compact 3×3 grid.
   - **Static/Special Pokémon Search, Map Highlight & Species Back-links** (`src/lib/special-encounters.ts`, `src/components/RegionMapView.tsx`, `src/components/SpeciesDetailView.tsx`): added `relatedSpecies` indexing, 6 Route 50 Battle Café entries (67 total special entries; 0 missing constants/slugs/regions), `SPECIAL_ENCOUNTERS_BY_SPECIES` reverse map, union wild+special area counts in map search dropdown (`Celebi` → `1 area · Special`, highlights `MAPSEC_ILEX_FOREST`; `Mew` → highlights off-grid `Faraway Island`; `Ivysaur` → `No map spot`, no dimming), and `Static & Special` links with unlock conditions + `Guide →` on `SpeciesDetailView.tsx`.
   - Verified `npm run typecheck`, `npm run build` (`172.51 kB` gzip JS), integrity script (`9` starters, `67` specials, `0` missing constants/slugs/regions), `curl` HTTP `200` on `celebi.png`/`sprigatito.png`, and browser QA (`final_step_104.png`).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
