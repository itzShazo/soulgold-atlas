# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T10:43:35Z`
**Status:** **Upgraded Area Preview Sidebar (Notable Battles, Filterable Special Encounters, Day/Night & Hard Areas) COMPLETE, QA-VERIFIED & PUSHED**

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
7. **Copy Cleanup, 9-Starter Picker & Static/Special Pokémon Map Search** (`bfa8f51`) — minimal UI copy, all 9 starters from `src/ui_birch_case.c`, `SPECIAL_ENCOUNTERS_BY_SPECIES` reverse index, Route 50 Battle Café entries (67 total), static/special map highlighting & species back-links.
8. **Upgraded Idle Area Preview Sidebar** (this commit):
   - Replaced sparse idle panel in `src/components/RegionMapView.tsx` with a live, scrollable hub:
     - Snapshot pills (`Badges`, `Hard`, `Special`) + active difficulty/time indicator.
     - **Notable Battles**: all 8 Gyms (`Falkner`, `Bugsy`, `Whitney`, `Morty`, `Chuck`, `Jasmine`, `Pryce`, `Clair`), `Blaine`, `Lance`, and `Gold / Crystal` (`Final Rival · Mt. Silver`) with sprites, live Normal/Hard ace levels, `Hard` tags, `Next` badge, defeated strikethrough, and click-to-open `trainers` tab.
     - **Special Encounters**: filter tabs (`Featured`, `Legend`, `Mythic`, `Gifts`) browsing all 67 entries with sprites, region names (`off-grid` tags), kind badges, and click-to-open `encounters` tab.
     - **Day ≠ Night Areas** and **Hard-Mode Boss Areas (21)** quick-jump chip strips.
     - Separate `sidebarHoveredId` highlights on-map tiles and off-grid cards on hover without flickering/swapping the sidebar.
   - Verified `npm run typecheck`, `npm run build`, `curl` HTTP `200` on `diancie.png`/`jirachi.png`, and browser QA (`final_step_116.png`).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
