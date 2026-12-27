# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T22:49:45Z`
**Status:** **Collapsible Starter Picker, Multi-Option Gift Carousel & Reset Run Confirm UI COMPLETE, QA-VERIFIED & PUSHED**

## Repository Details
- **Repo root:** `.` (`soulgold-atlas`)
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
8. **Upgraded Idle Area Preview Sidebar** (`34efe41`) — live snapshot header, Boss Battles (`Final Rival · Mt. Silver`), filterable Special Encounters (`Featured`/`Legend`/`Mythic`/`Gifts`), Day ≠ Night & Hard-Mode Boss Areas, zero-flicker `sidebarHoveredId` highlights.
9. **Security Hardening Audit** (`05bffef`, `0302640`, `5123e46`, `7891eac`, `820c513`) — removed local path from `CHECKPOINT.md`, `0` `npm audit` vulnerabilities, `rel="noopener noreferrer"`, markdown URL protocol validation, strict `sanitizeRun`/`importJson`, externalized `theme-init.js` + strict CSP (`script-src 'self'`) + `no-referrer`, least-privilege `deploy.yml` permissions.
10. **Nuzlocke Evolution Controls & Boss Battles Rename** (`f0b2d98`) — `EvolutionControls` on Starter + Alive/Boxed cards (single + branching evolutions, hidden on Dead, Oak's Dex updated) and `Boss Battles` heading.
11. **Ability Pokémon List Fix & Innate Unlock Levels (75 / 85 / 95)** (`c69cfb7`) — fixed `AbilityUsageEntry` object schema in `EntityDetailDrawer.tsx` / `types.ts`, added `Lv 75` / `Lv 85` / `Lv 95` badges and tooltips.
12. **Collapsible Starter Picker, Multi-Option Gift Carousel & Reset Run Confirm** (this commit):
    - **Collapsible Starter Picker** (`src/components/NuzlockeManagerView.tsx`): collapses to a slim single-row header (`Starter Pokémon · <Chosen>` + `Change` / `Reset starter`) immediately upon picking a starter, removing all controls underneath. Starter lives solely in Team / Boxed / Graveyard, which now supports inline nickname editing via a pencil icon on every card.
    - **Reset Run Confirm UI** (`src/lib/nuzlocke.tsx`, `src/components/NuzlockeManagerView.tsx`): added `resetRun(id)` and a `Reset run` button with an in-page confirmation bar (`Cancel` / `Confirm reset`) clearing encounters, defeated trainers, badges, and Pokédex progress for the active run only.
    - **All Gift Pokémon Options & Clickable Carousel** (`src/lib/special-encounters.ts`, `src/components/RouteDrawer.tsx`, `src/components/RegionMapView.tsx`): added `speciesNotes` and `Ash-Greninja` (30 trophies) to Route 40 (`5` total options), added `Odd Egg (Rival Gift)` (`7` options) and all `27` Gen 1–9 starters to Goldenrod Casino Gachapon (`68` total special entries; `0` missing constants/slugs/regions). Built `SpecialEncounterCard` with prev/next arrows, `1/N` counter, type badges, milestone notes, and clickable sprite pills in `RouteDrawer`; added multi-option sprite strips in map hover preview and option counts in idle `Area Preview`.
    - Verified `npm run typecheck`, `npm run build` (`177.22 kB` gzip JS), integrity check (`68` entries, `0` missing), and browser QA (`final_step_171.png`).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
