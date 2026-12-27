# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T09:11:00Z`
**Status:** **Phase 0 COMPLETE (pushed `0b5ac29`) | Phase 1 Step 3 COMPLETE (Badges + Interactive 28×15 Region Map + Off-Map Dock)**

## Completed Milestones
1. **Phase 0** (`528ca30`, `1d43e59`, `8bae7bd`, `0b5ac29`) — scaffold, sync pipeline, verifier, 4,440 verified `public/` assets (`10.12 MiB`), pushed to `origin/main`.
2. **Phase 1 — Core Foundation** (`759895a`) — `index.html`, `src/index.css`, extended `src/lib/types.ts`, `src/lib/format.ts`, `src/lib/router.ts`, `src/lib/data.ts`, `src/lib/ui-state.tsx`, `src/lib/nuzlocke.tsx`.
3. **Phase 1 — Badges & Interactive Region Map** (this commit):
   - Created `src/components/Badges.tsx` (TypeBadge, CategoryBadge, PokemonSprite, ItemIcon, StatusDot, DupesBadge, PanelEmpty)
   - Created `src/components/RegionMapView.tsx` (28×15 `fullmap_revealed.png` pixel-art SVG with cropped viewBox `224×120`, exact cell hitboxes, snapped `MAPSEC_DARK_CAVE` label, Highlight Pokémon autocomplete & pulsing tile match, Day/Night & Normal/Hard toggles, Labels/Sprites/Trainers layer toggles, auto-computed Gym Level Cap pill, pointer hover tooltip with top sprites, Off-Map dock for 9 off-grid areas)
   - Verified `npm run typecheck` exits `0`.

## Exact Next Step
Build **Phase 1 Route Drawer** (`src/components/RouteDrawer.tsx`):
- Encounters tab: Day/Night switcher, sub-area selector for duplicate/dungeon maps (`MAP_ROUTE34` vs `MAP_FOGGY_SHORE`, `Sprout Tower 1F–3F`, etc.), grouped by method (`Land`, `Water`, `Old/Good/Super Rod` via `getFishingRod(slotIndex)`, `Rock Smash`), rate bars, dupes-clause badges, inline Nuzlocke Caught/Missed/Skip/Nickname controls
- Trainers tab: route-level Normal/Hard toggle, defeated checkboxes (`${constant}:${difficulty}`), party cards showing species (clickable!), level, item (clickable!), ability + innates (clickable!), moves (clickable!), and expandable IVs/EVs/Nature
- Items & TMs tab: matching `itemsByRegionId` and `machinesByRegionId` entries.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
