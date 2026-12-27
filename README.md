# Soulgold Atlas

An interactive PokéNav-styled companion and reference atlas for the **Pokémon Soul Gold** ROM hack.

> **Status:** **Phase 0 complete** (project scaffold, reproducible upstream data pipeline, normalized cross-link indexes, integrity verifier, and live status shell).  
> Interactive map overlays, route drawer, Nuzlocke run manager, Bulbapedia species pages, and reference indexes are planned for Phases 1–3.

## Tech Stack

- **Frontend:** Vite 6, React 19, TypeScript (strict), Tailwind CSS v4
- **Data Pipeline:** Node.js ESM (`scripts/sync-data.mjs` and `scripts/verify-data.mjs`, zero external runtime dependencies)
- **Hosting:** Static build configured for GitHub Pages (`VITE_BASE_PATH`, default `/soulgold-atlas/`) via `.github/workflows/deploy.yml`

## Synced Asset Sizes (`v1.2.1`)

Measured from `public/` after `npm run sync-data` (excluding upstream `romhack-docs.json` and `party-export/`):

| Directory / Asset | Files | Actual Bytes | Disk Usage (`du -sh`) |
| --- | ---: | ---: | ---: |
| `public/data/` | 1,827 | 8.04 MiB (8,427,174 B) | 13M |
| `public/sprites/` | 2,610 | 2.07 MiB (2,173,018 B) | 11M |
| `public/maps/` | 2 | 15.6 KiB (15,964 B) | 20K |
| `public/version.json` | 1 | 32 B | 4K |
| **Total** | **4,440** | **10.12 MiB (10,616,188 B)** | **23M** |

*(Disk usage is larger than actual bytes due to 4 KiB filesystem block allocation across thousands of small PNG/JSON files.)*

### Generated Phase 0 Indexes (`public/data/`)

| File | Size | Contents |
| --- | ---: | --- |
| `map-regions.json` | 12,256 B | 28×15 tile grid from `region_map_layout.h` (69 `MAPSEC_*`, 135 cells) + 9 `OFFMAP_*` dock regions; display names only from `region_map_sections.json` |
| `location-map.json` | 73,525 B | 132/132 encounter `map` constants, 93/93 trainer `locations[0]` strings (441 trainers), 165 mapped item/TM location strings (200 wild held item rows excluded, 10 global/unmapped), 3 duplicate display-name groups |
| `gym-caps.json` | 3,875 B | Dynamic ace levels computed from `trainers.json` (badges 1–4 & 8, open-order scaled Chuck/Jasmine/Pryce at 4/5/6 badges, post-8th Blaine, Elite Four, Champion, Final Rival Crystal/Gold, FAQ soft caps) |
| `reverse-species-index.json` | 745,968 B | Keyed by all 959 `SPECIES_*` constants; 1,637 encounter links (3 `SPECIES_NONE` skipped, 4 Floette variants aliased to `SPECIES_FLOETTE_RED`, fishing `rod` labels annotated), 1,528 trainer party links (8 empty-constant `Darmanitan-Galar` slots aliased to `SPECIES_DARMANITAN_GALAR_STANDARD`), 455 `evoGroupId` + 358 `dexGroupId` dupes groups |

## Scripts

```bash
npm install          # Install dev/build dependencies
npm run sync-data    # Blobless sparse shallow clone of Eemeliri/soulgold + normalize + verify
npm run verify-data  # Independently verify all data, map, trainer, index, and sprite invariants
npm run typecheck    # Strict TypeScript check (tsc --noEmit)
npm run build        # Production Vite build to dist/
npm run dev          # Start local dev server
npm run preview      # Preview production dist/ bundle
```

`scripts/sync-data.mjs` supports optional flags:

```bash
node scripts/sync-data.mjs [--ref <git-ref>] [--src <local-upstream-dir>] [--out <public-dir>]
```

- Default `--ref`: `master`
- Default `--out`: `./public`
- Excludes `docs/data/romhack-docs.json` (~9.70 MiB duplicate bundle) and `docs/data/party-export/` (~584 KiB save-exporter metadata).
- Strips `?.*` cache-busting query strings from all trainer sprite paths (`437` entries updated; `4` empty trainer sprite fields preserved cleanly).

## Upstream Attribution & Credits

All game data, Pokémon/trainer/item/UI sprites, region map artwork, and guide text are sourced verbatim or normalized from **[`Eemeliri/soulgold`](https://github.com/Eemeliri/soulgold)** (`docs/version.json`: `v1.2.1`, branch `master`). Full credit for Pokémon Soul Gold and its documentation datasets belongs to Eemeliri and the contributors listed in the upstream repository.
