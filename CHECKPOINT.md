# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T23:03:20Z`
**Status:** **Alternate-Form "How to Obtain" Cards (160 Forms) COMPLETE, QA-VERIFIED & PUSHED**

## Repository Details
- **Repo root:** `.` (`soulgold-atlas`)
- **GitHub repository:** `https://github.com/itzShazo/soulgold-atlas` (public)
- **Live site:** `https://itzshazo.github.io/soulgold-atlas/` (`build_type: "workflow"`, `status: "built"`)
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
12. **Collapsible Starter Picker, Multi-Option Gift Carousel & Reset Run Confirm** (`5b92b7e`) — collapsible starter picker (no duplicate row underneath), inline nickname edit on Team/Box/Graveyard cards, `resetRun` with inline confirm UI, Route 40 Ash-Greninja + `speciesNotes`, Odd Egg (7 options), Gachapon (27 starters), clickable `SpecialEncounterCard` carousel & hover sprite strips.
13. **README & GitHub Public Page Refresh** (`af7d617`) — rewrote `README.md` for live app, updated GitHub description, homepage URL, and topics; confirmed Pages live via workflow.
14. **Alternate-Form "How to Obtain" Cards** (this commit):
    - Added `src/lib/form-changes.ts` with `45` verified static alternate-form acquisition entries (Creation Trio Origin forms, Primal Dialga, Shadow Lugia, Sky Shaymin, Forces of Nature Therian forms, Ogerpon masks, Urshifu scrolls, Bloodmoon Ursaluna, trophy/gift forms, Rotom appliances, battle shifts, Mega Rayquaza) + dynamic `parseMegaGuideForms()` parsing all `115` Mega Evolution pairs straight from `guides.json` (`0` missing slugs, `baseSlugs`, or items).
    - Added prominent **How to Obtain** card at the top of `src/components/SpeciesDetailView.tsx` showing badge, base-form link, shift method, clickable required item card with inline mapped map locations (e.g. Origin Dialga → `Adamant Orb` at `Indigo Plateau Pokemon Center` / `Spear Pillar Top`), move button, and guide deep link.
    - Verified `npm run typecheck`, `npm run build` (`180.89 kB` gzip JS), integrity check (`45` static + `115` Mega, `0` missing), and browser QA (`final_step_187.png`).

## Next Step
- Ready for ongoing feature polish or upstream data syncs (`npm run sync-data`). GitHub Pages is configured (`workflow`) and live at `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
