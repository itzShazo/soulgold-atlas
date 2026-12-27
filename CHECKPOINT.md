# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T09:12:00Z`
**Status:** **Phase 0 COMPLETE (pushed `0b5ac29`) | Phase 1 Step 4 COMPLETE (Route Drawer)**

## Completed Milestones
1. **Phase 0** (`528ca30`, `1d43e59`, `8bae7bd`, `0b5ac29`) — scaffold, sync pipeline, verifier, 4,440 verified `public/` assets (`10.12 MiB`), pushed to `origin/main`.
2. **Phase 1 — Core Foundation** (`759895a`) — theme, types, formatting, router, data loader, UI state, Nuzlocke store.
3. **Phase 1 — Badges & Interactive Region Map** (`a8b1016`) — `src/components/Badges.tsx`, `src/components/RegionMapView.tsx`.
4. **Phase 1 — Route Drawer** (this commit):
   - Created `src/components/RouteDrawer.tsx`:
     - Slide-over panel (desktop) / bottom sheet (mobile) with sub-area tabs for duplicate & dungeon maps
     - Encounters tab: Day/Night switcher, Land/Water/Rock Smash + Old/Good/Super Rod split (`getFishingRod`), rate bars, dupes-clause badge, inline Nuzlocke route control bar (`pending/caught/missed/skipped`, nickname, `alive/boxed/dead`) + quick row catch button
     - Trainers tab: route-level Normal/Hard switcher, sub-location grouping, defeated checkboxes keyed by `${constant}:${difficulty}`, Gym badge toggle buttons, party cards with clickable species/item/ability/innates/moves + expandable IVs/EVs/Nature
     - Items & TMs tab: mapped TMs/HMs and items with clickable entity detail links
   - Verified `npm run typecheck` exits `0`.
   - Minor note to wire in Step 5: gate RouteDrawer's Escape listener when `entityDrawer` or `searchOpen` is open so Escape only closes the topmost overlay.

## Exact Next Step
Build **Bulbapedia Species Pages & Entity Detail Drawers**:
- `src/components/EntityDetailDrawer.tsx` (Move / Ability / Item / TM/HM slide-over inspector with learners/users/locations!)
- `src/components/SpeciesDetailView.tsx` (`/pokemon/:slug` with right infobox, Shiny toggle, form switcher, Oak Dex / caught toggle, Base Stats bars, Evolution chain, clickable map-linked Locations & Acquisition Paths, tabbed Learnsets, Trainer appearances!)

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
