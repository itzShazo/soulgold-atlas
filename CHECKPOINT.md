# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T04:53:32Z`
**Status:** **Phase 0 COMPLETE** (Gate **PASS** — unanimous 5/5 in Iteration 3; finalizing & pushing to `origin/main`)

## Repository Details
- **Local path:** `/home/antigravity/soulgold-atlas`
- **GitHub repository:** `https://github.com/itzShazo/soulgold-atlas` (public)
- **Branch:** `main`
- **Upstream data source:** `https://github.com/Eemeliri/soulgold` (`docs/version.json`: `v1.2.1`)
- **Excluded upstream assets:** `docs/data/romhack-docs.json` (~10 MB duplicate bundle) and `docs/data/party-export/` (confirmed absent from `public/data/`)

## Verified Linear Commit History on `main` (Pre-Checkpoint)
1. `528ca30c54d008150bdbb506f3b0b7ba1441bb79` — `chore: complete Phase 0 scaffold, upstream sync pipeline, and data verification`
   - Phase 0 scaffold (Vite + React + TypeScript + Tailwind CSS), upstream sync pipeline, data verification script, GitHub Pages workflow, and all 4,440 `public/` assets (`romhack-docs.json` & `party-export/` excluded).
2. `1d43e5980ef14a2f28f28feae1049033577b360a` — `fix(phase0): remediate Iteration 2 data routing, staging, types, and verifier findings`
   - Iteration 2 fixes: `Battle Frontier Battle Pyramid Lobby` → `MAPSEC_VAJRA_DESERT_WEST`, atomic sibling staging/rollback in `scripts/sync-data.mjs`, nullable types in `src/lib/types.ts`, `verify-data.mjs` `itemIcons` (2,303 sprites) + strict CLI + stealth checks, `.github/workflows/deploy.yml` `cancel-in-progress: false`, `src/App.tsx` status pill, `src/lib/assets.ts` trim, `README.md` asset sizes.
3. `8bae7bd369b6b74e0ac1ec05ea2004620cc57387` — `fix(phase0): harden sprite path anchoring, verifier checks, and sync swap/args`
   - Iteration 3 polish: `scripts/verify-data.mjs` sprite-path anchoring to `spritesDir` + `..` + `.png` + `realpathSync`, `itemIcons` deleted-`src`, unconditional Pyramid Lobby check, `ability-usage.json` sprite scan; `scripts/sync-data.mjs` strict `parseArgs`, `warp_events.length === 1`, `pathExistsLstat`, guarded rollback/`keepBackup`/cleanup; `.gitignore` `.soulgold-sync-*`.

## Completed Files (Verified Against Repository)
- **Root / Config:**
  - `.gitignore`
  - `.github/workflows/deploy.yml`
  - `README.md`
  - `index.html`
  - `package.json`
  - `package-lock.json`
  - `tsconfig.json`
  - `vite.config.ts`
  - `CHECKPOINT.md` (this file)
- **Scripts:**
  - `scripts/sync-data.mjs`
  - `scripts/verify-data.mjs`
- **Source (`src/`):**
  - `src/App.tsx`
  - `src/index.css`
  - `src/main.tsx`
  - `src/lib/assets.ts`
  - `src/lib/types.ts` (31 exported interfaces)
- **Public Assets (`public/`):**
  - `public/version.json` (`{ "latestVersion": "v1.2.1" }`)
  - `public/maps/fullmap.png`, `public/maps/fullmap_revealed.png`
  - `public/data/`:
    - Generated Phase 0 files: `map-regions.json`, `location-map.json`, `gym-caps.json`, `reverse-species-index.json`
    - Upstream JSON datasets: `abilities.json`, `ability-index.json`, `ability-usage.json`, `encounters.json`, `frontier.json`, `guides.json`, `items.json`, `machines.json`, `move-index.json`, `moves.json`, `party-links.json`, `species.json`, `species-meta.json`, `trainers.json`, `ui.json`, `version.json`
    - Subdirectories: `move-learners/` (848 files), `species-details/` (959 files)
  - `public/sprites/`: `categories/` (3), `items/` (276), `pokemon/` (2,236), `trainers/` (73), `types/` (21), `ui/` (1)

## Measured `public/` Asset Sizes
- **Total:** `4,440` files | `10,616,188` bytes (`10.12 MiB`) | `23M` disk usage (`du -sh public`)
  - `public/data/`: `1,827` files | `8,427,174` bytes (`8.04 MiB`)
  - `public/sprites/`: `2,610` files | `2,173,018` bytes (`2.07 MiB`)
    - `categories/`: `3` files | `1,953` bytes (`0.00 MiB`)
    - `items/`: `276` files | `86,810` bytes (`0.08 MiB`)
    - `pokemon/`: `2,236` files | `2,012,346` bytes (`1.92 MiB`)
    - `trainers/`: `73` files | `65,766` bytes (`0.06 MiB`)
    - `types/`: `21` files | `5,102` bytes (`0.00 MiB`)
    - `ui/`: `1` file | `1,041` bytes (`0.00 MiB`)
  - `public/maps/`: `2` files | `15,964` bytes (`0.02 MiB`)
  - `public/version.json`: `1` file | `32` bytes
- **Exclusions verified:** `public/data/romhack-docs.json` (`false`), `public/data/party-export` (`false`)

## Verification Gate Summary
- **Iteration 1** (`528ca30`): **FAIL** (`reviewer_p0_2`, `challenger_p0_1`, `challenger_p0_2` `REQUEST_CHANGES`; `reviewer_p0_1` `APPROVE`; `auditor_p0_1` `CLEAN`)
- **Iteration 2** (`1d43e59`): **FAIL** (`challenger_p0_r2_2` `REQUEST_CHANGES` on `sprites/../version.json` traversal; `reviewer_p0_r2_1`, `reviewer_p0_r2_2`, `challenger_p0_r2_1` `APPROVE`; `auditor_p0_r2_1` `CLEAN`)
- **Iteration 3** (`8bae7bd`): **PASS** (unanimous **5/5**):
  - `reviewer_p0_r3_1`: **APPROVE** (0 Critical/Major/Medium, 21/21 probes pass)
  - `reviewer_p0_r3_2`: **APPROVE** (0 Critical/Major, 4 Minor non-blocking notes)
  - `challenger_p0_r3_1`: **APPROVE** (live sync byte-identical, 20/20 CLI args, dangling symlinks, fault-injected rollback, Pyramid warp count)
  - `challenger_p0_r3_2`: **APPROVE** (42+ probes; traversal/symlink/itemIcons/pyramid/ability-usage/CLI checks all pass)
  - `auditor_p0_r3_1`: **CLEAN** (0 integrity violations, 29/29 probes pass)
- Build, TypeScript check, and `npm run verify-data` all exit `0` at `8bae7bd`.

## Non-Blocking Carry-Forward Notes for Phase 1–3
- `MAPSEC_SPEAR_PILLAR` pixel marker in `fullmap_revealed.png` sits 1 tile right (`(2,1)`) vs `region_map_layout.h` `(0,0)` — confirm SVG hitbox preference during Phase 1 visual QA.
- `MAPSEC_DARK_CAVE` centroid `labelPos: (16.5, 5.5)` falls in `MAPSEC_NONE` gap cell `(16,5)` — snap label to a member cell `(15,5)` or `(17,5)` in Phase 1 map rendering.
- `guides.json` (`hidden-grottos`, `achievement-rewards`) contains markdown links to `images/*.png` (outside `docs/sprites/`; handle during Phase 3 Guides page).
- `TRAINER_RIVAL_CRYSTAL_FINAL` and `TRAINER_RIVAL_GOLD_FINAL` are gender-dependent mutual alternatives (both ace 75/76).
- `src/lib/types.ts` matches all 31 exported interfaces strictly; `TrainerPartyMon.itemIcon` (567 nulls) and `TrainerEntry.sprite` (4 nulls) are `string | null`.
- GitHub Pages deploy setting: confirm repo Pages source is set to **"GitHub Actions"** before Phase 3 live deploy.

## Exact Next Step
- **Phase 1** per approved design spec:
  - PokéNav dark teal-slate/amber theme
  - 28×15 interactive SVG region map
  - Route Drawer
  - Multi-profile `localStorage` Nuzlocke store

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
