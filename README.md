# Soulgold Atlas

An interactive PokéNav-styled region map, Pokédex, boss planner, and Nuzlocke companion for the **Pokémon Soul Gold** ROM hack (`v1.2.1`).

**[Open Live Site →](https://itzshazo.github.io/soulgold-atlas/)**

## Features

- **Interactive Region Map**
  - Clean 28×15 Johto pixel map plus 9 off-grid areas (islands, caves, and postgame zones) with hover preview and click-to-pin route inspection.
  - **Day / Night** toggle highlighting areas with unique time-of-day species differences (`Route 36`, `Tohjo Falls`, `Dark Cave`).
  - **Normal / Hard** toggle highlighting all 21 areas with changed Hard-mode boss fights.
  - **Pokémon search highlight** covering both wild encounters and static, mythical, gift, and trade locations (including off-grid areas).
  - **Area Preview sidebar** with live badge progress, **Boss Battles** (8 Gyms, Blaine, Lance, and Mt. Silver), filterable **Special Encounters** (`Featured`, `Legend`, `Mythic`, `Gifts`), Day ≠ Night chips, and Hard-mode boss quick jumps.

- **Route Inspector & Multi-Option Gifts**
  - Tabbed **Encounters**, **Trainers**, and **Items & TMs** panels with per-route Nuzlocke status tracking and Dupes Clause indicators.
  - Full trainer parties with moves, held items, ability + innate unlock levels (`75` / `85` / `95`), IV/EV/nature spreads, and defeated checkboxes.
  - Interactive carousel for multi-option gifts and specials (e.g., Route 40 Trophy Milestones, Goldenrod Odd Egg & Starter Gachapon, Ruins of Alph fossils, Cherrygrove choice, and Bill's gifts).

- **Nuzlocke Run Manager**
  - Multi-profile runs saved locally in your browser with JSON export/import and an in-page **Reset run** confirmation menu.
  - Collapsible picker for all **9 Soul Gold starters** (`Chespin / Fennekin / Froakie`, `Chikorita / Cyndaquil / Totodile`, `Sprigatito / Torchic / Popplio`).
  - **Team (Alive) / Boxed / Graveyard (Dead)** management with inline nickname editing and **single/branching evolution** controls that keep Oak's Dex updated.
  - **Gym Badges & Level Caps** auto-updating for Normal and Hard modes, plus an ordered **150-slot Encounter Log** (starter, all 132 wild maps, gifts, and trades).

- **Reference Atlas & Guides**
  - Bulbapedia-style **Pokédex** pages (959 species & forms) with base stats, evolutions, wild & static locations linked back to the map, learnsets, and Soul Gold innates (`Lv 75 / 85 / 95`).
  - **Trainers** (sorted by canonical encounter path, level, or name), **Movedex**, **Abilities** (with full Regular/Hidden & Innate Pokémon lists), **Items**, **TMs & HMs**, **Battle Frontier Sets**, and **Guides** with internal cross-linking.
  - Global `Cmd/Ctrl + K` command palette and switchable **Dark / Light** PokéNav themes.

## Data Snapshot (`v1.2.1`)

All data and sprites are synced locally under `public/` (4,440 files, ~10.1 MiB) with zero runtime backend required:

- `132` wild encounter maps across `69` grid regions + `9` off-grid areas
- `441` trainer entries (`354` Normal, `87` Hard) across `93` locations
- `959` Pokémon species & forms (`public/data/species.json`)
- `68` static legendary, mythical, gift, trade, and Battle Café entries
- `150`-slot canonical Nuzlocke progression log

## Local Development

```bash
npm install          # Install dependencies
npm run dev          # Start local dev server
npm run typecheck    # Run strict TypeScript check
npm run build        # Build production bundle to dist/
npm run preview      # Preview dist/ locally
```

### Updating Upstream Data

```bash
npm run sync-data    # Sparse clone Eemeliri/soulgold, normalize indexes, and verify
npm run verify-data  # Validate data, map, trainer, index, and sprite invariants
```

`scripts/sync-data.mjs` accepts optional flags:

```bash
node scripts/sync-data.mjs [--ref <git-ref>] [--src <local-upstream-dir>] [--out <public-dir>]
```

## Tech Stack & Security

- **Frontend:** Vite 6, React 19, TypeScript (strict), Tailwind CSS v4, `react-markdown` + `remark-gfm`, `lucide-react`
- **Deployment:** GitHub Pages via `.github/workflows/deploy.yml` with least-privilege job permissions (`contents: read` on build, `pages: write` / `id-token: write` on deploy only)
- **Browser Hardening:** Strict Content Security Policy (`script-src 'self'`, externalized `theme-init.js`), `no-referrer` meta policy, validated markdown URLs, and schema-validated Nuzlocke JSON imports
- **Privacy:** All run saves and preferences stay in your browser's `localStorage`—no accounts, analytics, or external tracking

## Attribution

All game data, Pokémon/trainer/item/UI sprites, region map artwork, and guide content are sourced and normalized from **[`Eemeliri/soulgold`](https://github.com/Eemeliri/soulgold)** (`v1.2.1`). Full credit for Pokémon Soul Gold and its documentation datasets belongs to Eemeliri and the contributors listed upstream.
