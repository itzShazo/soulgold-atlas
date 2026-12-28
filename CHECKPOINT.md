# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-28T00:01:15Z`
**Status:** **Guides Revamp, Internal Atlas Auto-Linker & Frontier Page Size (up to 250) COMPLETE, QA-VERIFIED & READY TO PUSH**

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
14. **Alternate-Form "How to Obtain" Cards** (`1f87c44`) — `src/lib/form-changes.ts` (`45` static forms + `115` dynamic Mega guide entries, `0` missing), prominent `How to Obtain` card on `SpeciesDetailView.tsx` with clickable base form, item drawer, inline mapped locations, move button, and guide deep link.
15. **Encounters Tab Re-click Fix & Slow-Blinking Selected Location Highlight** (`231ac2d`):
    - Fixed `src/App.tsx` so clicking the already-selected region ignores redundant navigation (preserving `?tab=encounters`).
    - Fixed `src/components/RouteDrawer.tsx` so regions with static/gift/special encounters (`Goldenrod City`, `Azalea Town`, `Olivine Lighthouse`, etc.) default to `Encounters` even when they have 0 wild encounter maps.
    - Added `.map-selected-blink` and `.offmap-selected-blink` slow pulsing highlights in `src/index.css` (`prefers-reduced-motion` respected) and wired them in `src/components/RegionMapView.tsx` (taking priority on selected on-map tiles and off-grid dock cards until closing or switching locations/tabs). Removed default browser focus ring (`focus:outline-none`) spotted in QA screenshot (`final_step_195.png`).
    - Verified `npm run typecheck`, `npm run build`, and browser QA (`eevee-starter` → Goldenrod City → re-click stays on `Encounters 6`; Route 29 & `Faraway Island` blink transitions; Close clears all blink classes; fresh Goldenrod click defaults to `Encounters 6`).
16. **Special Evolution "How to Obtain" Cards & Moves Tab Crash Fix** (`7b73792`):
    - Generated `public/data/pre-evolutions.json` (`384` evolved targets, `170` non-plain-level edges across `156` species) and updated `scripts/sync-data.mjs` so future upstream syncs regenerate it automatically.
    - Added `PreEvolutionEntry` in `src/lib/types.ts` and cached `loadPreEvolutions()` in `src/lib/data.ts`.
    - Updated `src/components/SpeciesDetailView.tsx` to show a prominent **How to Obtain (`Special Evolution`)** card directly on evolved Pokémon pages (with clickable pre-evolution chip, condition label, resolved item + mapped locations, move drawer button, and mapped region link), plus backward `From <Pre-Evo>` cards in the **Evolutions** section for all evolved species.
    - Fixed the Moves tab gray-out/crash root cause: `MoveData.abilityBoosts` is `Array<{ ability: string; percent: number }>` in `moves.json` (previously mistyped as `string[]`), causing React to crash and unmount `#root` whenever a boosted move (`Aerial Ace`, `Aura Sphere`, `Bite`, `Air Cutter`, `Crunch`, etc.) was opened. Fixed typing in `src/lib/types.ts` and rendering in `src/components/EntityDetailDrawer.tsx` (`Sharpness (+50%)`, `Iron Fist (+20%)`, etc.).
    - Added `AtlasErrorBoundary` in `src/App.tsx` wrapping the main route views and `EntityDetailDrawer` so future unexpected render errors stay contained to a panel with Retry instead of blanking the app.
    - Verified `npm run verify-data`, `npm run typecheck`, `npm run build`, and browser QA (`24` moves rapidly clicked on `#/moves` with `0` crashes, boost chips clickable; `annihilape`, `kingambit`, `sirfetchd`, `leafeon`, `milotic`, `bulbasaur`, `ivysaur` all verified, `final_step_225.png`).
17. **Nuzlocke Drag-and-Drop Tiles, Evolution Undo & Interactive Stat Editor** (`3ac1802`):
    - Added `src/lib/pokemon-stats.ts` with all 25 standard natures, EV/IV limits (`252` max/stat, `510` total, `31` IV), budget clamping, and exact Gen 3+ stat formula (including Shedinja HP = 1).
    - Extended `RouteEncounterRecord` in `src/lib/nuzlocke.tsx` with `evolutionHistory`, `level`, `ability`, `nature`, `moves`, `evs`, `ivs` with strict JSON sanitization, plus `evolveEncounter()` and `undoEvolveEncounter()` multi-step undo helpers.
    - Created `src/components/NuzlockeMonEditorModal.tsx` (moved `EvolutionControls` here): nickname, level slider/input, status switcher, evolve + multi-step undo evolution, ability selector with descriptions & Soul Gold innate unlock highlights (`Lv 75 / 85 / 95`), nature selector with `▲`/`▼` indicators, 4 searchable move slots (`Learnable` with source tags & `All`), EV sliders (`0–252`, step `4`, clamped to `510`, `Max`/`0`, `Reset EVs`), compact IV inputs (`0–31`), live calculated stats, and notes.
    - Redesigned `src/components/NuzlockeManagerView.tsx` Team (Alive) / Boxed / Graveyard (Dead) into auto-sized (`minmax(98px, 1fr)`), progression-sorted drag-and-drop PC-box tiles with zero Alive/Box/Dead buttons on tiles, grayscale graveyard sprites, bottom type stripe, 1-click corner Undo Evolution button when history exists, and click-to-edit modal.
    - Verified `npm run typecheck`, `npm run build`, and browser QA (`dragTo()` across all 3 zones, 2-step evolve + in-modal/corner undo, Lv 90 innate unlocks, HA description, Timid live stat math, Learnable & All move assignment, EV 252+252+6=510 clamping, reload persistence, dark/light themes, `final_step_249.png`).
18. **Guides Revamp, Internal Atlas Auto-Linker & Frontier Page Size (up to 250)** (this commit):
    - Created `src/lib/guide-linker.ts` compiling longest-first word-boundary matcher over `AtlasCoreData` (items, Pokémon + regional/special aliases, map regions + aliases, notable moves/abilities, tabs), stripping `{small}` Pandoc image tokens, and extracting heading TOC items.
    - Created `src/components/GuidesView.tsx` (replacing inline `GuidesView` in `ReferenceViews.tsx`, passing `core` from `App.tsx`): grouped sidebar with icons & full-guide search, mobile guide pill bar, sticky scrollable `ON THIS PAGE` TOC (fixed `shrink-0` button sizing found in QA), styled section cards/callouts, clickable screenshot lightbox, internal Atlas entity chips (items with mini icons, Pokémon, map pins, moves/abilities), prev/next guide nav, and a custom filterable **Mega Stone Card Grid** (`22` stones, `230` sprite evolution pairs) for `megaevolutions`.
    - Added `Open in Items/Moves/Abilities/TMs tab →` footer deep-link in `src/components/EntityDetailDrawer.tsx` and synced `?q=` URL parameter in `MovesView`, `AbilitiesView`, `ItemsView`, and `MachinesView`.
    - Upgraded `FrontierView` in `src/components/ReferenceViews.tsx` with configurable `Per page` selector (`24`, `48`, `96`, `150`, `250`), live range indicator (`Showing X–Y of Z sets`), and clickable ability/item drawer links.
    - Verified `npm run typecheck`, `npm run build`, and browser QA (`hidden-grottos`, `megaevolutions`, `achievement-rewards`, `faq` TOC fix, sidebar search, `Open in Items tab` deep-link, Frontier `250` per page, 0 JS/CSP errors, `final_step_261.png` & `final_step_267.png`).

## Next Step
- Ready for ongoing feature polish or upstream data syncs (`npm run sync-data`). GitHub Pages is configured (`workflow`) and live at `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
