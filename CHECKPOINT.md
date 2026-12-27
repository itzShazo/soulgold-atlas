# Soulgold Atlas — CHECKPOINT

**Last updated:** `2026-12-27T10:52:40Z`
**Status:** **Security Hardening Audit COMPLETE, BUILD & CSP-VERIFIED & PUSHED**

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
8. **Upgraded Idle Area Preview Sidebar** (`34efe41`) — live snapshot header, Notable Battles (`Final Rival · Mt. Silver`), filterable Special Encounters (`Featured`/`Legend`/`Mythic`/`Gifts`), Day ≠ Night & Hard-Mode Boss Areas, zero-flicker `sidebarHoveredId` highlights.
9. **Security Hardening Audit** (`05bffef`, `0302640`, `5123e46`, `7891eac`):
   - **Secrets & Repo Exposure** (`05bffef`): removed absolute local path from `CHECKPOINT.md`; verified zero `.env` files, keys, tokens, or private URLs in working tree, git history, or `dist/`.
   - **Dependency Audit**: `npm audit` reported **0 vulnerabilities** (`info/low/moderate/high/critical: 0`).
   - **XSS & Safe Rendering** (`0302640`): zero unsafe DOM/eval APIs; upgraded external links to `rel="noopener noreferrer"`; added explicit URL protocol validation for markdown links & images in `ReferenceViews.tsx`; hardened `sanitizeRun` & `importJson` in `nuzlocke.tsx` (null-prototype maps, dangerous-key filter, 2 MB cap, strict type/enum/length checks, 50-run cap).
   - **CSP & Browser Hardening** (`5123e46`): extracted inline theme script to `public/theme-init.js` (`%BASE_URL%theme-init.js`) so CSP `script-src` stays strictly `'self'` without `'unsafe-inline'`; added tailored CSP + `<meta name="referrer" content="no-referrer" />` in `index.html`.
   - **GitHub Actions Hardening** (`7891eac`): scoped `pages: write` and `id-token: write` strictly to `deploy` job, kept `contents: read` on top-level & `build`, added `persist-credentials: false` on checkout.
   - Verified `npm run typecheck`, `npm run build` (`174.53 kB` gzip JS), `curl` HTTP `200` on `theme-init.js`/`guides.json`, and browser smoke test (0 CSP violations, Light reload persistence verified).

## Next Step / User Action
- Switch GitHub Pages **Source** from `Deploy from a branch` to **`GitHub Actions`** at `https://github.com/itzShazo/soulgold-atlas/settings/pages` and run **Deploy to GitHub Pages** once to publish `https://itzshazo.github.io/soulgold-atlas/`.

## Mandatory Checkpoint Rule (`2026-12-27T04:47:57Z`)
> After every completed subtask or milestone, immediately write the current state, completed files, and exact next step to `CHECKPOINT.md` and commit changes to git. Assume the session could terminate unexpectedly at any second.
