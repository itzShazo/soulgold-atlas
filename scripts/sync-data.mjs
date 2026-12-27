#!/usr/bin/env node
/**
 * Reproducible upstream sync, normalization, and cross-link index generator
 * for Soulgold Atlas.
 *
 * Usage:
 *   node scripts/sync-data.mjs [--ref <git-ref>] [--src <local-upstream-dir>] [--out <public-dir>]
 *
 * Zero external runtime dependencies (Node built-ins + git).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyPublicDir } from './verify-data.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const UPSTREAM_REPO_URL = 'https://github.com/Eemeliri/soulgold.git';
const DEFAULT_REF = 'master';
const DEFAULT_OUT = path.join(REPO_ROOT, 'public');

const EXCLUDED_DATA_NAMES = new Set(['romhack-docs.json', 'party-export']);

const FISHING_RATE_PATTERN = [70, 30, 60, 20, 20, 40, 40, 15, 4, 1];
const FISHING_RODS = [
  { rod: 'Old Rod', start: 0, end: 2 },
  { rod: 'Good Rod', start: 2, end: 5 },
  { rod: 'Super Rod', start: 5, end: 10 },
];

const OFFMAP_REGIONS = [
  { id: 'OFFMAP_SOUTH_JOHTO_SEA', name: 'South Johto Sea', kind: 'offmap' },
  { id: 'OFFMAP_SOUTH_SHORE', name: 'South Shore', kind: 'offmap' },
  { id: 'OFFMAP_LOST_WOODS', name: 'Lost Woods', kind: 'offmap' },
  { id: 'OFFMAP_SOUTHERN_SIDEPATH', name: 'Southern Sidepath', kind: 'offmap' },
  { id: 'OFFMAP_ABANDONED_LAB', name: 'Abandoned Lab', kind: 'offmap' },
  { id: 'OFFMAP_METEOR_ISLAND', name: 'Meteor Island', kind: 'offmap' },
  { id: 'OFFMAP_FARAWAY_ISLAND', name: 'Faraway Island', kind: 'offmap' },
  { id: 'OFFMAP_NAMELESS_CAVE', name: 'Nameless Cave', kind: 'offmap' },
  { id: 'OFFMAP_TITLE_DEFENSE', name: 'Title Defense', kind: 'offmap' },
];

// Verified upstream aliases for species missing from docs/data/species.json
const ENCOUNTER_SPECIES_ALIASES = {
  SPECIES_FLOETTE_BLUE: 'SPECIES_FLOETTE_RED',
  SPECIES_FLOETTE_ORANGE: 'SPECIES_FLOETTE_RED',
  SPECIES_FLOETTE_WHITE: 'SPECIES_FLOETTE_RED',
  SPECIES_FLOETTE_YELLOW: 'SPECIES_FLOETTE_RED',
};

const TRAINER_PARTY_NAME_ALIASES = {
  'Darmanitan-Galar': 'SPECIES_DARMANITAN_GALAR_STANDARD',
};

const UNMAPPED_GLOBAL_ITEM_LOCATIONS = new Map([
  ['Any fishing spot', 'Global fishing loot table (not bound to a single route)'],
  ['Fishing', 'Global fishing loot table (not bound to a single route)'],
  [
    'Given by Elm during the story after 8th badge.',
    'Story event prose string (New Bark Town Lab)',
  ],
  [
    "Obtained after finishing rival's postgame legendary story",
    'Postgame story event prose string',
  ],
  [
    'Obtained from Rival before arriving in Violet City',
    'Early story event prose string',
  ],
  ['Dewford Town Gym', 'Leftover Hoenn string in upstream v1.2.1 data'],
  ['Route 110 Trick House End', 'Leftover Hoenn string in upstream v1.2.1 data'],
  ['Route 119 Weather Institute 2F', 'Leftover Hoenn string in upstream v1.2.1 data'],
  ['Shoal Cave Low Tide Ice Room', 'Leftover Hoenn string in upstream v1.2.1 data'],
  ['Sstidal Rooms', 'Leftover Hoenn string in upstream v1.2.1 data'],
]);

function parseArgs(argv) {
  let ref = DEFAULT_REF;
  let src = null;
  let out = DEFAULT_OUT;

  const requireValue = (flag, value) => {
    if (!value || value.startsWith('-')) {
      throw new Error(`Missing or invalid value for ${flag} (flag-like arguments are not allowed)`);
    }
    return value;
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--ref') {
      ref = requireValue('--ref', argv[i + 1]);
      i += 1;
    } else if (arg === '--src') {
      src = path.resolve(requireValue('--src', argv[i + 1]));
      i += 1;
    } else if (arg === '--out') {
      out = path.resolve(requireValue('--out', argv[i + 1]));
      i += 1;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  return { ref, src, out };
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data)}\n`, 'utf8');
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = '89504e470d0a1a0a';
  if (buf.length < 24 || buf.subarray(0, 8).toString('hex') !== sig) {
    throw new Error(`Invalid PNG file: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function copyDirFiltered(srcDir, destDir, excludeNames = new Set()) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (excludeNames.has(entry.name)) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function stripQueryString(raw) {
  return raw.split('?')[0];
}

function getFishingRod(slotIndex) {
  for (const bucket of FISHING_RODS) {
    if (slotIndex >= bucket.start && slotIndex < bucket.end) return bucket.rod;
  }
  throw new Error(`Invalid fishing_mons slot index: ${slotIndex}`);
}

/* -------------------------------------------------------------------------- */
/* Union-find for dupes groups                                                */
/* -------------------------------------------------------------------------- */

function createUnionFind(keys) {
  const parent = new Map();
  for (const k of keys) parent.set(k, k);

  function find(x) {
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root);
    let curr = x;
    while (curr !== root) {
      const next = parent.get(curr);
      parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  function union(a, b) {
    if (!parent.has(a) || !parent.has(b)) return;
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return;
    // Always pick lexicographically smallest root for deterministic IDs
    if (ra < rb) parent.set(rb, ra);
    else parent.set(ra, rb);
  }

  function groups(prefix) {
    const map = new Map();
    for (const k of keys) {
      const r = find(k);
      if (!map.has(r)) map.set(r, []);
      map.get(r).push(k);
    }
    const out = {};
    const memberToGroupId = new Map();
    for (const [root, members] of [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const sorted = [...members].sort();
      const id = `${prefix}:${root}`;
      out[id] = sorted;
      for (const m of sorted) memberToGroupId.set(m, id);
    }
    return { groups: out, memberToGroupId };
  }

  return { union, groups };
}

/* -------------------------------------------------------------------------- */
/* Step 1: Parse map-regions.json from region_map_layout.h + sections JSON    */
/* -------------------------------------------------------------------------- */

function buildMapRegions(srcDir, revealedMapPath) {
  const layoutPath = path.join(srcDir, 'src/data/region_map/region_map_layout.h');
  const sectionsPath = path.join(srcDir, 'src/data/region_map/region_map_sections.json');

  const layoutText = fs.readFileSync(layoutPath, 'utf8');
  const sectionsJson = readJson(sectionsPath);

  // Extract ONLY display name from region_map_sections.json (ignore stale x/y/w/h)
  const nameById = new Map();
  for (const sec of sectionsJson.map_sections ?? []) {
    if (sec?.id && typeof sec.name === 'string' && sec.name.trim().length > 0) {
      nameById.set(sec.id, sec.name.trim());
    }
  }

  const firstBrace = layoutText.indexOf('{');
  const lastBrace = layoutText.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Could not parse sRegionMap_MapSectionLayout outer braces');
  }
  const inner = layoutText.slice(firstBrace + 1, lastBrace);
  const rows = [...inner.matchAll(/\{([^}]+)\}/g)].map((m) =>
    m[1]
      .split(',')
      .map((tok) => tok.trim())
      .filter(Boolean),
  );

  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  if (height !== 15 || width !== 28) {
    throw new Error(`Expected 15x28 layout grid, parsed ${height}x${width}`);
  }

  const cellsByRegion = new Map();
  for (let y = 0; y < height; y += 1) {
    if (rows[y].length !== width) {
      throw new Error(`Row ${y} length mismatch: expected ${width}, got ${rows[y].length}`);
    }
    for (let x = 0; x < width; x += 1) {
      const id = rows[y][x];
      if (!id.startsWith('MAPSEC_')) {
        throw new Error(`Unexpected token in region_map_layout.h at (${x},${y}): ${id}`);
      }
      if (id === 'MAPSEC_NONE') continue;
      if (!cellsByRegion.has(id)) cellsByRegion.set(id, []);
      cellsByRegion.get(id).push({ x, y });
    }
  }

  const regions = [...cellsByRegion.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, cells]) => {
      const name = nameById.get(id);
      if (!name) {
        throw new Error(`Grid region ${id} missing display name in region_map_sections.json`);
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let sumX = 0;
      let sumY = 0;
      for (const c of cells) {
        if (c.x < minX) minX = c.x;
        if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y;
        if (c.y > maxY) maxY = c.y;
        sumX += c.x;
        sumY += c.y;
      }
      return {
        id,
        name,
        kind: 'grid',
        cells,
        bbox: {
          x: minX,
          y: minY,
          w: maxX - minX + 1,
          h: maxY - minY + 1,
        },
        labelPos: {
          x: Number((sumX / cells.length + 0.5).toFixed(2)),
          y: Number((sumY / cells.length + 0.5).toFixed(2)),
        },
      };
    });

  const dims = readPngDimensions(revealedMapPath);
  const tileSize = 8;
  const offsetX = 1;
  const offsetY = 1;

  return {
    width,
    height,
    tileSize,
    image: {
      src: 'maps/fullmap_revealed.png',
      width: dims.width,
      height: dims.height,
      crop: {
        x: offsetX * tileSize,
        y: offsetY * tileSize,
        w: width * tileSize,
        h: height * tileSize,
      },
      offsetX,
      offsetY,
    },
    regions,
    offMap: OFFMAP_REGIONS,
  };
}

/* -------------------------------------------------------------------------- */
/* Step 2: Build location-map.json                                            */
/* -------------------------------------------------------------------------- */

function readOptionalMapJson(srcDir, mapFolderName) {
  const filePath = path.join(srcDir, 'data', 'maps', mapFolderName, 'map.json');
  if (!fs.existsSync(filePath)) return null;
  return readJson(filePath);
}

function buildLocationMap(srcDir, mapRegions, encounters, trainers, items, machines) {
  const allRegionDefs = [...mapRegions.regions, ...mapRegions.offMap];
  const regionById = new Map(allRegionDefs.map((r) => [r.id, r]));

  // Verify upstream map.json files when present
  const r33s = readOptionalMapJson(srcDir, 'Route33South');
  const r33s2 = readOptionalMapJson(srcDir, 'Route33South_2');
  const latiRoom = readOptionalMapJson(srcDir, 'LatiTempleSouldewRoom');
  const arcadeHall = readOptionalMapJson(srcDir, 'GoldenrodBattleArcadeHallway');
  const pyramidLobby = readOptionalMapJson(srcDir, 'BattleFrontier_BattlePyramidLobby');
  const vajraWest2 = readOptionalMapJson(srcDir, 'VajraDesertWest_2');

  const r33sIsEastOf2 =
    Boolean(r33s?.connections?.some((c) => c.direction === 'left' && c.map === 'MAP_ROUTE33SOUTH_2')) &&
    Boolean(r33s2?.connections?.some((c) => c.direction === 'right' && c.map === 'MAP_ROUTE33SOUTH'));

  const latiRegionId = latiRoom?.region_map_section ?? null;
  const latiVerified = Boolean(latiRegionId && regionById.has(latiRegionId));

  const arcadeSec = arcadeHall?.region_map_section ?? null;
  const arcadeVerified = Boolean(arcadeSec);

  const pyramidWarpsToVajra =
    Array.isArray(pyramidLobby?.warp_events) &&
    pyramidLobby.warp_events.length === 1 &&
    pyramidLobby.warp_events[0]?.dest_map === 'MAP_VAJRA_DESERT_WEST_2';
  const vajraWest2RegionId = vajraWest2?.region_map_section ?? null;
  const pyramidVerified = Boolean(
    pyramidWarpsToVajra && vajraWest2RegionId && regionById.has(vajraWest2RegionId),
  );

  const assertRegion = (id, ctx) => {
    if (!regionById.has(id)) {
      throw new Error(`Invalid regionId "${id}" referenced by ${ctx}`);
    }
    return id;
  };

  // Explicit encounter MAP_* constant -> { regionId, subAreaLabel?, notes? }
  const resolveEncounterRegion = (area) => {
    const m = area.map;

    // Duplicate display-name disambiguations
    if (m === 'MAP_ROUTE34') {
      return { regionId: 'MAPSEC_ROUTE_34', subAreaLabel: 'Route 34' };
    }
    if (m === 'MAP_FOGGY_SHORE') {
      return { regionId: 'MAPSEC_ROUTE_34', subAreaLabel: 'Foggy Shore' };
    }
    if (m === 'MAP_METEOR_CAVE1') {
      return { regionId: 'OFFMAP_METEOR_ISLAND', subAreaLabel: 'Floor 1' };
    }
    if (m === 'MAP_METEOR_CAVE2') {
      return { regionId: 'OFFMAP_METEOR_ISLAND', subAreaLabel: 'Floor 2' };
    }
    if (m === 'MAP_ROUTE33SOUTH') {
      return {
        regionId: 'OFFMAP_SOUTH_JOHTO_SEA',
        subAreaLabel: r33sIsEastOf2 ? 'Surface (East)' : 'Area 1',
        notes: r33sIsEastOf2
          ? 'Verified via data/maps/Route33South/map.json (connects left to MAP_ROUTE33SOUTH_2)'
          : undefined,
      };
    }
    if (m === 'MAP_ROUTE33SOUTH_2') {
      return {
        regionId: 'OFFMAP_SOUTH_JOHTO_SEA',
        subAreaLabel: r33sIsEastOf2 ? 'Surface (West)' : 'Area 2',
        notes: r33sIsEastOf2
          ? 'Verified via data/maps/Route33South_2/map.json (connects right to MAP_ROUTE33SOUTH, left to MAP_FOGGY_SHORE2)'
          : undefined,
      };
    }
    if (m === 'MAP_ROUTE33SOUTH_UNDERWATER') {
      return { regionId: 'OFFMAP_SOUTH_JOHTO_SEA', subAreaLabel: 'Underwater' };
    }

    // Verified off-map dock areas
    if (m === 'MAP_FOGGY_SHORE2') return { regionId: 'OFFMAP_SOUTH_SHORE' };
    if (m === 'MAP_FOGGY_FOREST') return { regionId: 'OFFMAP_LOST_WOODS' };
    if (m === 'MAP_SOUTH_PASSAGE_SIDE') return { regionId: 'OFFMAP_SOUTHERN_SIDEPATH' };
    if (m === 'MAP_SOUTH_PASSAGE_END') return { regionId: 'OFFMAP_ABANDONED_LAB' };
    if (m === 'MAP_FARAWAY_ISLAND_JUNGLE') return { regionId: 'OFFMAP_FARAWAY_ISLAND' };
    if (m.startsWith('MAP_CERULEAN_CAVE_')) return { regionId: 'OFFMAP_NAMELESS_CAVE' };

    // Verified parent grid mappings for sub-areas & dungeons
    if (m === 'MAP_SOUTHERN_PASSAGE') return { regionId: 'MAPSEC_SOUTH_SEA' };
    if (m.startsWith('MAP_SPROUT_TOWER_')) return { regionId: 'MAPSEC_VIOLET_CITY' };
    if (m.startsWith('MAP_BURNED_TOWER_') || m.startsWith('MAP_TIN_TOWER_')) {
      return { regionId: 'MAPSEC_ECRUTEAK_CITY' };
    }
    if (m.startsWith('MAP_ROCKET_HIDEOUT_')) return { regionId: 'MAPSEC_MAHOGANY_TOWN' };
    if (m === 'MAP_DRAGONS_DEN_CAVERN') return { regionId: 'MAPSEC_BLACKTHORN_CITY' };
    if (m.startsWith('MAP_CLIFF_EDGE_')) return { regionId: 'MAPSEC_ROUTE_47' };
    if (m === 'MAP_KITAKAMI_WELL_B1F') return { regionId: 'MAPSEC_KITAKAMI_VILLAGE' };
    if (m.startsWith('MAP_KITAKAMI_MOUNTAIN')) return { regionId: 'MAPSEC_KITAKAMI_MOUNTAIN' };
    if (m === 'MAP_KITAKAMI_BORDER') return { regionId: 'MAPSEC_KITAKAMI_BORDER' };
    if (m === 'MAP_BATTLE_FACTORY_GROUNDS') return { regionId: 'MAPSEC_BATTLE_FACTORY' };
    if (m === 'MAP_ROUTE50' || m.startsWith('MAP_ROUTE50UNDERWATER')) {
      return { regionId: 'MAPSEC_ROUTE50' };
    }
    if (m.startsWith('MAP_OLIVINE_CITY')) return { regionId: 'MAPSEC_OLIVINE_CITY' };
    if (m.startsWith('MAP_DARK_CAVE_')) return { regionId: 'MAPSEC_DARK_CAVE' };
    if (m.startsWith('MAP_RUINS_OF_ALPH_')) return { regionId: 'MAPSEC_RUINS_OF_ALPH' };
    if (m.startsWith('MAP_UNION_CAVE_')) return { regionId: 'MAPSEC_UNION_CAVE' };
    if (m.startsWith('MAP_SLOWPOKE_WELL_')) return { regionId: 'MAPSEC_SLOWPOKE_WELL' };
    if (m.startsWith('MAP_NATIONAL_PARK_')) return { regionId: 'MAPSEC_NATIONAL_PARK' };
    if (m.startsWith('MAP_WHIRL_ISLANDS_')) return { regionId: 'MAPSEC_WHIRL_ISLANDS' };
    if (m.startsWith('MAP_MT_MORTAR_')) return { regionId: 'MAPSEC_MT_MORTAR' };
    if (m.startsWith('MAP_ICE_PATH_')) return { regionId: 'MAPSEC_ICE_PATH' };
    if (m.startsWith('MAP_MT_SILVER_')) return { regionId: 'MAPSEC_MT_SILVER' };
    if (m.startsWith('MAP_VICTORY_ROAD_KANTO_')) return { regionId: 'MAPSEC_VICTORY_ROAD' };
    if (m.startsWith('MAP_SAFARI_ZONE_')) return { regionId: 'MAPSEC_SAFARI_ZONE' };
    if (m.startsWith('MAP_SNOWTOP_MOUNTAIN')) return { regionId: 'MAPSEC_SNOWTOP_MOUNTAIN' };
    if (m.startsWith('MAP_RAILWAY_CAVE')) return { regionId: 'MAPSEC_RAILWAY_CAVE' };
    if (m === 'MAP_VAJRA_DESERT') return { regionId: 'MAPSEC_VAJRA_DESERT_WEST' };
    if (m.startsWith('MAP_VAJRA_DESERT_EAST')) return { regionId: 'MAPSEC_VAJRA_DESERT_EAST' };
    if (m.startsWith('MAP_VAJRA_PYRAMID_')) return { regionId: 'MAPSEC_VAJRA_PYRAMID' };
    if (m === 'MAP_TOHJO_FALLS_CAVERN') return { regionId: 'MAPSEC_TOHJO_FALLS' };
    if (m === 'MAP_TOHJO_PASS') return { regionId: 'MAPSEC_TOHJO_PASS' };
    if (m === 'MAP_ILEX_FOREST') return { regionId: 'MAPSEC_ILEX_FOREST' };
    if (m === 'MAP_LAKE_OF_RAGE') return { regionId: 'MAPSEC_LAKE_OF_RAGE' };
    if (m === 'MAP_NEW_BARK_TOWN') return { regionId: 'MAPSEC_NEW_BARK_TOWN' };
    if (m === 'MAP_CHERRYGROVE_CITY') return { regionId: 'MAPSEC_CHERRYGROVE_CITY' };
    if (m === 'MAP_VIOLET_CITY') return { regionId: 'MAPSEC_VIOLET_CITY' };
    if (m === 'MAP_ECRUTEAK_CITY') return { regionId: 'MAPSEC_ECRUTEAK_CITY' };
    if (m === 'MAP_CIANWOOD_CITY') return { regionId: 'MAPSEC_CIANWOOD_CITY' };
    if (m === 'MAP_BLACKTHORN_CITY') return { regionId: 'MAPSEC_BLACKTHORN_CITY' };
    if (m === 'MAP_RINTO_VILLAGE') return { regionId: 'MAPSEC_RINTO_VILLAGE' };

    const routeMatch = /^MAP_ROUTE(\d+)$/.exec(m);
    if (routeMatch) {
      return { regionId: `MAPSEC_ROUTE_${routeMatch[1]}` };
    }

    throw new Error(`Unmapped encounter map constant: ${m} ("${area.name}")`);
  };

  // Shared display-name resolver for trainers.json, items.json, machines.json
  const resolveDisplayLocation = (loc, ctx) => {
    // Explicit verified overrides first
    const exactOverrides = {
      'Title Defense': { regionId: 'OFFMAP_TITLE_DEFENSE' },
      'South Shore': { regionId: 'OFFMAP_SOUTH_SHORE' },
      'Lost Woods': { regionId: 'OFFMAP_LOST_WOODS' },
      'Abandoned Lab': { regionId: 'OFFMAP_ABANDONED_LAB' },
      'Meteor Island': { regionId: 'OFFMAP_METEOR_ISLAND' },
      'Nameless Cave B1F': { regionId: 'OFFMAP_NAMELESS_CAVE' },
      'Nameless Cave B2F': { regionId: 'OFFMAP_NAMELESS_CAVE' },
      'Battle Cafe': { regionId: 'MAPSEC_ROUTE50' },
      'Bellchime Trail': { regionId: 'MAPSEC_ECRUTEAK_CITY' },
      "Dragon's Den Cavern": { regionId: 'MAPSEC_BLACKTHORN_CITY' },
      'Bug Catching Contest': { regionId: 'MAPSEC_NATIONAL_PARK' },
      'Deep Ilex Forest': { regionId: 'MAPSEC_ILEX_FOREST' },
      'Safari Zone Gate': { regionId: 'MAPSEC_SAFARI_ZONE_GATE' },
      'Spear Pillar Top': { regionId: 'MAPSEC_SPEAR_PILLAR' },
      'Gate Route 39North': { regionId: 'MAPSEC_ROUTE_39' },
      'Gate Goldenrod City Route 35': { regionId: 'MAPSEC_ROUTE_35' },
      'Gate Route 43': { regionId: 'MAPSEC_ROUTE_43' },
      'Gate Route 40 Trainer Hill Courtyard': { regionId: 'MAPSEC_ROUTE_40' },
      'Mahogany Town Shop': { regionId: 'MAPSEC_MAHOGANY_TOWN' },
      'Goldenrod Apartment': { regionId: 'MAPSEC_GOLDENROD_CITY' },
      'Goldenrod Flower Shop': { regionId: 'MAPSEC_GOLDENROD_CITY' },
      'Goldenrod Flower Shop by showing Shaymin': {
        regionId: 'MAPSEC_GOLDENROD_CITY',
        subAreaLabel: 'Goldenrod Flower Shop',
      },
      'Goldenrod Battle Arcade': { regionId: 'MAPSEC_GOLDENROD_CITY' },
      'Rocket Arcade': {
        regionId: 'MAPSEC_GOLDENROD_CITY',
        subAreaLabel: 'Rocket Arcade',
        ...(arcadeVerified
          ? {
              notes: `Verified via data/maps/GoldenrodBattleArcadeHallway/map.json (uses ${arcadeSec}, coinciding with Goldenrod City at grid coords 8,9–8,10)`,
            }
          : {}),
      },
      'Lati Temple Souldew Room': {
        regionId: latiVerified ? latiRegionId : 'MAPSEC_VAJRA_DESERT_EAST',
        subAreaLabel: 'Lati Temple Souldew Room',
        ...(latiVerified
          ? {
              notes: `Verified via data/maps/LatiTempleSouldewRoom/map.json (${latiRegionId})`,
            }
          : {}),
      },
      'Battle Frontier Battle Pyramid Lobby': {
        regionId: pyramidVerified ? vajraWest2RegionId : 'MAPSEC_VAJRA_DESERT_WEST',
        ...(pyramidVerified
          ? {
              notes: `Verified via data/maps/BattleFrontier_BattlePyramidLobby/map.json and data/maps/VajraDesertWest_2/map.json (sole warp targets MAP_VAJRA_DESERT_WEST_2 in ${vajraWest2RegionId})`,
            }
          : {}),
      },
      'Indigo Plateau Pokemon Center': { regionId: 'MAPSEC_INDIGO_PLATEAU' },
      'Cianwood Gym': { regionId: 'MAPSEC_CIANWOOD_CITY' },
      'Olivine City Lighthouse': { regionId: 'MAPSEC_OLIVINE_LIGHTHOUSE' },
      'Goldenrod Shore': { regionId: 'MAPSEC_GOLDENROD_SHORE' },
      'Battle Tower': { regionId: 'MAPSEC_BATTLE_TOWER' },
    };
    if (exactOverrides[loc]) return exactOverrides[loc];

    // Prefix rules for cities, dungeons, routes
    const prefixRules = [
      ['Azalea Town', 'MAPSEC_AZALEA_TOWN'],
      ['Battle Factory', 'MAPSEC_BATTLE_FACTORY'],
      ['Battle Frontier', 'MAPSEC_BATTLE_FACTORY'],
      ['Blackthorn City', 'MAPSEC_BLACKTHORN_CITY'],
      ['Burned Tower', 'MAPSEC_ECRUTEAK_CITY'],
      ['Cherrygrove City', 'MAPSEC_CHERRYGROVE_CITY'],
      ['Cianwood City', 'MAPSEC_CIANWOOD_CITY'],
      ['Dark Cave', 'MAPSEC_DARK_CAVE'],
      ['Ecruteak City', 'MAPSEC_ECRUTEAK_CITY'],
      ['Goldenrod City', 'MAPSEC_GOLDENROD_CITY'],
      ['Ice Path', 'MAPSEC_ICE_PATH'],
      ['Ilex Forest', 'MAPSEC_ILEX_FOREST'],
      ['Kitakami Border', 'MAPSEC_KITAKAMI_BORDER'],
      ['Kitakami Houses', 'MAPSEC_KITAKAMI_VILLAGE'],
      ['Kitakami Mountain', 'MAPSEC_KITAKAMI_MOUNTAIN'],
      ['Kitakami Temple', 'MAPSEC_KITAKAMI_VILLAGE'],
      ['Kitakami Well', 'MAPSEC_KITAKAMI_VILLAGE'],
      ['Lake of Rage', 'MAPSEC_LAKE_OF_RAGE'],
      ['Mahogany Town', 'MAPSEC_MAHOGANY_TOWN'],
      ['Mt Mortar', 'MAPSEC_MT_MORTAR'],
      ['Mt. Silver', 'MAPSEC_MT_SILVER'],
      ['National Park', 'MAPSEC_NATIONAL_PARK'],
      ['New Bark Town', 'MAPSEC_NEW_BARK_TOWN'],
      ['Olivine City', 'MAPSEC_OLIVINE_CITY'],
      ['Pokemon League', 'MAPSEC_INDIGO_PLATEAU'],
      ['Railway Cave', 'MAPSEC_RAILWAY_CAVE'],
      ['Rinto Village', 'MAPSEC_RINTO_VILLAGE'],
      ['Rocket Hideout', 'MAPSEC_MAHOGANY_TOWN'],
      ['Ruins of Alph', 'MAPSEC_RUINS_OF_ALPH'],
      ['Slowpoke Well', 'MAPSEC_SLOWPOKE_WELL'],
      ['Snowtop Mountain', 'MAPSEC_SNOWTOP_MOUNTAIN'],
      ['Sprout Tower', 'MAPSEC_VIOLET_CITY'],
      ['Tin Tower', 'MAPSEC_ECRUTEAK_CITY'],
      ['Tohjo Falls', 'MAPSEC_TOHJO_FALLS'],
      ['Tohjo Pass', 'MAPSEC_TOHJO_PASS'],
      ['Union Cave', 'MAPSEC_UNION_CAVE'],
      ['Vajra Desert East', 'MAPSEC_VAJRA_DESERT_EAST'],
      ['Vajra Desert West', 'MAPSEC_VAJRA_DESERT_WEST'],
      ['Vajra Pyramid', 'MAPSEC_VAJRA_PYRAMID'],
      ['Victory Road', 'MAPSEC_VICTORY_ROAD'],
      ['Violet City', 'MAPSEC_VIOLET_CITY'],
      ['Whirl Islands', 'MAPSEC_WHIRL_ISLANDS'],
    ];

    for (const [prefix, regionId] of prefixRules) {
      if (loc === prefix || loc.startsWith(`${prefix} `)) {
        return { regionId };
      }
    }

    const routeMatch = /^Route\s+(\d+)\b/.exec(loc);
    if (routeMatch) {
      const num = routeMatch[1];
      const candidate = num === '50' ? 'MAPSEC_ROUTE50' : `MAPSEC_ROUTE_${num}`;
      if (regionById.has(candidate)) {
        return { regionId: candidate };
      }
    }

    throw new Error(`Unmapped display location (${ctx}): "${loc}"`);
  };

  // Build encounters map
  const encounterEntries = {};
  const displayNameToMaps = new Map();
  for (const area of encounters) {
    const resolved = resolveEncounterRegion(area);
    const regionId = assertRegion(resolved.regionId, `encounter ${area.map}`);
    const entry = {
      map: area.map,
      displayName: area.name,
      regionId,
      subAreaLabel: resolved.subAreaLabel ?? area.name,
      hasTimeVariants: Boolean(area.hasTimeVariants),
    };
    if (resolved.notes) entry.notes = resolved.notes;
    encounterEntries[area.map] = entry;

    if (!displayNameToMaps.has(area.name)) displayNameToMaps.set(area.name, []);
    displayNameToMaps.get(area.name).push(area.map);
  }

  const duplicates = [...displayNameToMaps.entries()]
    .filter(([, maps]) => maps.length > 1)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([displayName, maps]) => ({
      displayName,
      maps: [...maps].sort(),
    }));

  // Build trainers map
  const trainerCounts = new Map();
  for (const t of trainers) {
    if (!Array.isArray(t.locations) || t.locations.length !== 1) {
      throw new Error(`Trainer ${t.constant}:${t.difficulty} must have exactly 1 location`);
    }
    const loc = t.locations[0];
    trainerCounts.set(loc, (trainerCounts.get(loc) ?? 0) + 1);
  }

  const trainerEntries = {};
  for (const [loc, count] of [...trainerCounts.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const resolved = resolveDisplayLocation(loc, 'trainers.json');
    const regionId = assertRegion(resolved.regionId, `trainer location "${loc}"`);
    trainerEntries[loc] = {
      location: loc,
      regionId,
      subAreaLabel: resolved.subAreaLabel ?? loc,
      trainerCount: count,
    };
  }

  // Build items + machines display-name map (excluding Wild held item rows)
  let excludedWildHeldCount = 0;
  const itemLocationSet = new Set();
  for (const rec of [...items, ...machines]) {
    for (const loc of rec.locations ?? []) {
      const src = (loc.source ?? '').toLowerCase();
      if (src.startsWith('wild held item')) {
        excludedWildHeldCount += 1;
        continue;
      }
      itemLocationSet.add(loc.map);
    }
  }

  const mappedItems = {};
  const unmappedGlobal = [];
  const unmappedGlobalNotes = {};
  for (const loc of [...itemLocationSet].sort((a, b) => a.localeCompare(b))) {
    if (UNMAPPED_GLOBAL_ITEM_LOCATIONS.has(loc)) {
      unmappedGlobal.push(loc);
      unmappedGlobalNotes[loc] = UNMAPPED_GLOBAL_ITEM_LOCATIONS.get(loc);
      continue;
    }
    const resolved = resolveDisplayLocation(loc, 'items.json/machines.json');
    const regionId = assertRegion(resolved.regionId, `item location "${loc}"`);
    const entry = {
      displayName: loc,
      regionId,
    };
    if (resolved.subAreaLabel) entry.subAreaLabel = resolved.subAreaLabel;
    if (resolved.notes) entry.notes = resolved.notes;
    mappedItems[loc] = entry;
  }

  // Build per-region summary index
  const regionsSummary = {};
  for (const r of allRegionDefs) {
    regionsSummary[r.id] = {
      id: r.id,
      name: r.name,
      kind: r.kind,
      encounterMaps: [],
      trainerLocations: [],
      trainerCount: 0,
      itemLocationNames: [],
    };
  }
  for (const enc of Object.values(encounterEntries)) {
    regionsSummary[enc.regionId].encounterMaps.push(enc.map);
  }
  for (const tr of Object.values(trainerEntries)) {
    regionsSummary[tr.regionId].trainerLocations.push(tr.location);
    regionsSummary[tr.regionId].trainerCount += tr.trainerCount;
  }
  for (const it of Object.values(mappedItems)) {
    regionsSummary[it.regionId].itemLocationNames.push(it.displayName);
  }
  for (const summary of Object.values(regionsSummary)) {
    summary.encounterMaps.sort();
    summary.trainerLocations.sort();
    summary.itemLocationNames.sort();
  }

  return {
    regions: regionsSummary,
    encounters: encounterEntries,
    trainers: trainerEntries,
    items: {
      mapped: mappedItems,
      excludedWildHeldCount,
      unmappedGlobal,
      unmappedGlobalNotes,
    },
    offMapIds: mapRegions.offMap.map((r) => r.id),
    duplicates,
  };
}

/* -------------------------------------------------------------------------- */
/* Step 3: Build gym-caps.json dynamically from trainers.json + guides.json   */
/* -------------------------------------------------------------------------- */

function parseFaqSoftCaps(guides) {
  const faq = guides.find((g) => g.slug === 'faq');
  if (!faq || typeof faq.content !== 'string') return [];
  const sectionMatch = /###\s*Level caps\?\s*([\s\S]*?)(?:\n###|$)/i.exec(faq.content);
  if (!sectionMatch) return [];
  const nums = sectionMatch[1].match(/\b\d+\b/g) ?? [];
  return nums.map((n) => Number.parseInt(n, 10)).filter((n) => Number.isFinite(n) && n > 0 && n <= 100);
}

function buildGymCaps(versionInfo, trainers, guides) {
  const byKey = new Map();
  for (const t of trainers) {
    byKey.set(`${t.constant}:${t.difficulty}`, t);
  }

  const requireTrainer = (constant, difficulty) => {
    const t = byKey.get(`${constant}:${difficulty}`);
    if (!t) {
      throw new Error(`Missing required trainer for gym-caps.json: ${constant}:${difficulty}`);
    }
    return t;
  };

  const aceLevel = (trainer) => Math.max(...trainer.party.map((p) => p.level));
  const softCapsFromFaq = parseFaqSoftCaps(guides);

  const fixedSpecs = [
    { slot: 1, label: 'Falkner', constant: 'TRAINER_FALKNER_1', faqIndex: 0 },
    { slot: 2, label: 'Bugsy', constant: 'TRAINER_BUGSY_1', faqIndex: 1 },
    { slot: 3, label: 'Whitney', constant: 'TRAINER_WHITNEY_1', faqIndex: 2 },
    { slot: 4, label: 'Morty', constant: 'TRAINER_MORTY_1', faqIndex: 3 },
  ];

  const scaledLeaders = ['CHUCK', 'JASMINE', 'PRYCE'];
  const scaledTiersSpec = [
    { slot: 5, badgesOwned: 4, suffix: '_1', faqIndex: 4 },
    { slot: 6, badgesOwned: 5, suffix: '_1_2', faqIndex: 5 },
    { slot: 7, badgesOwned: 6, suffix: '_1_3', faqIndex: 6 },
  ];

  const badges = [];
  for (const spec of fixedSpecs) {
    const normal = requireTrainer(spec.constant, 'Normal');
    const hard = requireTrainer(spec.constant, 'Hard');
    badges.push({
      slot: spec.slot,
      kind: 'fixed',
      label: spec.label,
      constant: spec.constant,
      location: normal.locations[0],
      normalAce: aceLevel(normal),
      hardAce: aceLevel(hard),
      faqSoftCap: softCapsFromFaq[spec.faqIndex] ?? null,
    });
  }

  const scaledTiers = [];
  for (const tierSpec of scaledTiersSpec) {
    const leaders = scaledLeaders.map((name) => {
      const constant = `TRAINER_${name}${tierSpec.suffix}`;
      const normal = requireTrainer(constant, 'Normal');
      const hard = requireTrainer(constant, 'Hard');
      return {
        leader: name.charAt(0) + name.slice(1).toLowerCase(),
        constant,
        location: normal.locations[0],
        normalAce: aceLevel(normal),
        hardAce: aceLevel(hard),
      };
    });
    const normalMax = Math.max(...leaders.map((l) => l.normalAce));
    const hardMax = Math.max(...leaders.map((l) => l.hardAce));
    scaledTiers.push({
      slot: tierSpec.slot,
      badgesOwned: tierSpec.badgesOwned,
      suffix: tierSpec.suffix,
      normalMax,
      hardMax,
      leaders,
    });
    badges.push({
      slot: tierSpec.slot,
      kind: 'scaled',
      label: `Chuck / Jasmine / Pryce (${tierSpec.badgesOwned} badges)`,
      badgesOwned: tierSpec.badgesOwned,
      suffix: tierSpec.suffix,
      normalAce: normalMax,
      hardAce: hardMax,
      faqSoftCap: softCapsFromFaq[tierSpec.faqIndex] ?? null,
    });
  }

  const clairN = requireTrainer('TRAINER_CLAIR_1', 'Normal');
  const clairH = requireTrainer('TRAINER_CLAIR_1', 'Hard');
  badges.push({
    slot: 8,
    kind: 'fixed',
    label: 'Clair',
    constant: 'TRAINER_CLAIR_1',
    location: clairN.locations[0],
    normalAce: aceLevel(clairN),
    hardAce: aceLevel(clairH),
    // FAQ lists 55 for Rocket takeover event before 58 for Clair
    faqSoftCap: softCapsFromFaq[8] ?? null,
  });

  const postBadgeSpecs = [
    {
      order: 1,
      tier: 'post-8th',
      label: 'Blaine (Olivine Port)',
      constant: 'TRAINER_BLAINE_OLIVINE',
      notes: 'Post-8th badge event',
    },
    { order: 2, tier: 'league', label: 'Will (Elite Four)', constant: 'TRAINER_WILL_1' },
    { order: 3, tier: 'league', label: 'Koga (Elite Four)', constant: 'TRAINER_KOGA_1' },
    { order: 4, tier: 'league', label: 'Bruno (Elite Four)', constant: 'TRAINER_BRUNO_1' },
    { order: 5, tier: 'league', label: 'Karen (Elite Four)', constant: 'TRAINER_KAREN_1' },
    { order: 6, tier: 'league', label: 'Lance (Champion)', constant: 'TRAINER_LANCE_1' },
    {
      order: 7,
      tier: 'postgame',
      label: 'Crystal (Final Rival)',
      constant: 'TRAINER_RIVAL_CRYSTAL_FINAL',
    },
    {
      order: 8,
      tier: 'postgame',
      label: 'Gold (Final Rival)',
      constant: 'TRAINER_RIVAL_GOLD_FINAL',
    },
  ];

  const postBadge = postBadgeSpecs.map((spec) => {
    const normal = requireTrainer(spec.constant, 'Normal');
    const hard = requireTrainer(spec.constant, 'Hard');
    const entry = {
      order: spec.order,
      tier: spec.tier,
      label: spec.label,
      constant: spec.constant,
      location: normal.locations[0],
      normalAce: aceLevel(normal),
      hardAce: aceLevel(hard),
    };
    if (spec.notes) entry.notes = spec.notes;
    return entry;
  });

  return {
    sourceVersion: versionInfo.latestVersion,
    softCapsFromFaq,
    badges,
    postBadge,
    scaledPool: {
      constants: scaledLeaders.map((name) => `TRAINER_${name}`),
      tiers: scaledTiers,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Step 4: Build reverse-species-index.json                                   */
/* -------------------------------------------------------------------------- */

function buildReverseSpeciesIndex(
  versionInfo,
  species,
  speciesMeta,
  encounters,
  trainers,
  locationMap,
) {
  const speciesConstants = species.map((s) => s.constant).sort();
  const speciesByConstant = new Map(species.map((s) => [s.constant, s]));

  // Union-find for evoGroups (speciesEvolutions + megaEvolutions)
  const evoUf = createUnionFind(speciesConstants);
  for (const [src, edges] of Object.entries(speciesMeta.speciesEvolutions ?? {})) {
    for (const edge of edges) {
      evoUf.union(src, edge.target);
    }
  }
  for (const mega of speciesMeta.megaEvolutions ?? []) {
    evoUf.union(mega.source, mega.target);
  }
  const evoResult = evoUf.groups('evo');

  // Union-find for dexGroups (evo + mega + shared dex number)
  const dexUf = createUnionFind(speciesConstants);
  for (const [src, edges] of Object.entries(speciesMeta.speciesEvolutions ?? {})) {
    for (const edge of edges) {
      dexUf.union(src, edge.target);
    }
  }
  for (const mega of speciesMeta.megaEvolutions ?? []) {
    dexUf.union(mega.source, mega.target);
  }
  const byDex = new Map();
  for (const sp of species) {
    if (!byDex.has(sp.dex)) byDex.set(sp.dex, []);
    byDex.get(sp.dex).push(sp.constant);
  }
  for (const members of byDex.values()) {
    for (let i = 1; i < members.length; i += 1) {
      dexUf.union(members[0], members[i]);
    }
  }
  const dexResult = dexUf.groups('dex');

  const speciesIndex = {};
  for (const constant of speciesConstants) {
    const sp = speciesByConstant.get(constant);
    speciesIndex[constant] = {
      constant,
      slug: sp.slug,
      dex: sp.dex,
      evoGroupId: evoResult.memberToGroupId.get(constant),
      dexGroupId: dexResult.memberToGroupId.get(constant),
      encounters: [],
      trainers: [],
    };
  }

  const aliases = {};
  const skippedEncounterSlots = [];
  let aliasedEncounterCount = 0;

  for (const area of encounters) {
    const encMeta = locationMap.encounters[area.map];
    if (!encMeta) throw new Error(`Missing location-map entry for ${area.map}`);

    for (const variant of area.variants) {
      for (const method of variant.methods) {
        if (method.key === 'fishing_mons') {
          const rates = method.mons.map((m) => m.rate);
          const sum = rates.reduce((a, b) => a + b, 0);
          if (sum !== 300 || rates.join(',') !== FISHING_RATE_PATTERN.join(',')) {
            throw new Error(
              `Unexpected fishing_mons rate pattern in ${area.map} (${variant.time}): ${rates.join(',')}`,
            );
          }
        }

        method.mons.forEach((mon, idx) => {
          if (!mon.hasSpecies || mon.species === 'SPECIES_NONE') {
            skippedEncounterSlots.push({
              map: area.map,
              time: variant.time,
              method: method.method,
              species: mon.species,
            });
            return;
          }

          let targetConstant = mon.species;
          let variantSpecies;
          let variantSprite;
          if (!speciesByConstant.has(targetConstant)) {
            const aliasTarget = ENCOUNTER_SPECIES_ALIASES[targetConstant];
            if (!aliasTarget || !speciesByConstant.has(aliasTarget)) {
              throw new Error(
                `Unresolved encounter species "${mon.species}" in ${area.map} (${variant.time})`,
              );
            }
            aliases[targetConstant] = aliasTarget;
            variantSpecies = targetConstant;
            variantSprite = mon.sprite ? stripQueryString(mon.sprite) : undefined;
            targetConstant = aliasTarget;
            aliasedEncounterCount += 1;
          }

          const ref = {
            map: area.map,
            regionId: encMeta.regionId,
            time: variant.time,
            method: method.method,
            minLevel: mon.minLevel,
            maxLevel: mon.maxLevel,
            rate: mon.rate,
          };
          if (method.key === 'fishing_mons') {
            ref.rod = getFishingRod(idx);
          }
          if (variantSpecies) ref.variantSpecies = variantSpecies;
          if (variantSprite) ref.variantSprite = variantSprite;

          speciesIndex[targetConstant].encounters.push(ref);
        });
      }
    }
  }

  let aliasedTrainerCount = 0;
  for (const t of trainers) {
    const key = `${t.constant}:${t.difficulty}`;
    const location = t.locations[0];
    const trMeta = locationMap.trainers[location];
    if (!trMeta) throw new Error(`Missing location-map entry for trainer location "${location}"`);

    t.party.forEach((mon, partyIndex) => {
      let targetConstant = mon.constant;
      if (!targetConstant || !speciesByConstant.has(targetConstant)) {
        const aliasTarget = TRAINER_PARTY_NAME_ALIASES[mon.name];
        if (!aliasTarget || !speciesByConstant.has(aliasTarget)) {
          throw new Error(
            `Unresolved trainer party mon in ${key}: constant="${mon.constant}" name="${mon.name}"`,
          );
        }
        aliases[mon.name] = aliasTarget;
        targetConstant = aliasTarget;
        aliasedTrainerCount += 1;
      }

      speciesIndex[targetConstant].trainers.push({
        key,
        constant: t.constant,
        difficulty: t.difficulty,
        location,
        regionId: trMeta.regionId,
        level: mon.level,
        partyIndex,
      });
    });
  }

  // Deterministic ordering
  for (const entry of Object.values(speciesIndex)) {
    entry.encounters.sort(
      (a, b) =>
        a.map.localeCompare(b.map) ||
        a.time.localeCompare(b.time) ||
        a.method.localeCompare(b.method) ||
        (a.rod ?? '').localeCompare(b.rod ?? '') ||
        b.rate - a.rate ||
        a.minLevel - b.minLevel ||
        a.maxLevel - b.maxLevel ||
        (a.variantSpecies ?? '').localeCompare(b.variantSpecies ?? ''),
    );
    entry.trainers.sort(
      (a, b) => a.key.localeCompare(b.key) || a.partyIndex - b.partyIndex,
    );
  }

  const sortedAliases = {};
  for (const k of Object.keys(aliases).sort()) {
    sortedAliases[k] = aliases[k];
  }

  return {
    data: {
      version: versionInfo.latestVersion,
      dupesGroups: {
        evoGroups: evoResult.groups,
        dexGroups: dexResult.groups,
      },
      aliases: sortedAliases,
      skippedEncounterSlots,
      species: speciesIndex,
    },
    stats: {
      aliasedEncounterCount,
      aliasedTrainerCount,
      skippedEncounterCount: skippedEncounterSlots.length,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

function cloneUpstream(ref, tempRoot) {
  console.log(`Cloning ${UPSTREAM_REPO_URL} (ref: ${ref}) via blobless sparse shallow clone...`);
  execFileSync(
    'git',
    [
      'clone',
      '--depth',
      '1',
      '--filter=blob:none',
      '--sparse',
      '--branch',
      ref,
      UPSTREAM_REPO_URL,
      tempRoot,
    ],
    { stdio: 'inherit' },
  );
  execFileSync(
    'git',
    [
      '-C',
      tempRoot,
      'sparse-checkout',
      'set',
      '--no-cone',
      '/docs/data/',
      '!/docs/data/romhack-docs.json',
      '!/docs/data/party-export/',
      '/docs/sprites/',
      '/docs/version.json',
      '/graphics/pokenav/region_map/',
      '/src/data/region_map/',
      '/data/maps/LatiTempleSouldewRoom/map.json',
      '/data/maps/GoldenrodBattleArcadeHallway/map.json',
      '/data/maps/BattleFrontier_BattlePyramidLobby/map.json',
      '/data/maps/VajraDesertWest_2/map.json',
      '/data/maps/Route33South/map.json',
      '/data/maps/Route33South_2/map.json',
    ],
    { stdio: 'inherit' },
  );
}

function validateUpstreamSource(srcDir) {
  if (!fs.existsSync(srcDir) || !fs.statSync(srcDir).isDirectory()) {
    throw new Error(`Upstream source directory does not exist or is not a directory: ${srcDir}`);
  }
  const requiredDirs = ['docs/data', 'docs/sprites'];
  const requiredFiles = [
    'docs/version.json',
    'graphics/pokenav/region_map/fullmap_revealed.png',
    'graphics/pokenav/region_map/fullmap.png',
    'src/data/region_map/region_map_layout.h',
    'src/data/region_map/region_map_sections.json',
  ];
  for (const rel of requiredDirs) {
    const full = path.join(srcDir, rel);
    if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) {
      throw new Error(`Missing required upstream directory: ${full}`);
    }
  }
  for (const rel of requiredFiles) {
    const full = path.join(srcDir, rel);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      throw new Error(`Missing required upstream file: ${full}`);
    }
  }
}

function pathExistsLstat(p) {
  try {
    fs.lstatSync(p);
    return true;
  } catch (err) {
    if (err?.code === 'ENOENT') return false;
    throw err;
  }
}

function swapStagedOutputs(stagingDir, outDir, backupDir, entries) {
  fs.mkdirSync(outDir, { recursive: true });
  const backedUp = [];
  const swapped = [];
  let rollbackFailed = false;
  try {
    for (const name of entries) {
      const target = path.join(outDir, name);
      const staged = path.join(stagingDir, name);
      const backup = path.join(backupDir, name);
      if (pathExistsLstat(target)) {
        fs.renameSync(target, backup);
        backedUp.push(name);
      }
      fs.renameSync(staged, target);
      swapped.push(name);
    }
  } catch (swapErr) {
    for (const name of swapped.reverse()) {
      try {
        fs.rmSync(path.join(outDir, name), { recursive: true, force: true });
      } catch (rbErr) {
        rollbackFailed = true;
        console.error(
          `Warning: rollback failed removing swapped output "${name}": ${rbErr instanceof Error ? rbErr.message : String(rbErr)}`,
        );
      }
    }
    for (const name of backedUp.reverse()) {
      const backup = path.join(backupDir, name);
      const target = path.join(outDir, name);
      try {
        if (pathExistsLstat(backup)) {
          fs.renameSync(backup, target);
        }
      } catch (rbErr) {
        rollbackFailed = true;
        console.error(
          `Warning: rollback failed restoring backup "${name}" from ${backup}: ${rbErr instanceof Error ? rbErr.message : String(rbErr)}`,
        );
      }
    }
    if (rollbackFailed) {
      swapErr.keepBackup = true;
      console.error(`Rollback incomplete; backup preserved at: ${backupDir}`);
    }
    throw swapErr;
  }
}

function main() {
  const { ref, src, out } = parseArgs(process.argv.slice(2));
  let tempDir = null;
  let stagingDir = null;
  let backupDir = null;
  let keepBackup = false;
  let srcDir = src;

  try {
    if (!srcDir) {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'soulgold-sync-'));
      srcDir = path.join(tempDir, 'soulgold');
      cloneUpstream(ref, srcDir);
    } else {
      console.log(`Using local upstream directory: ${srcDir}`);
    }

    // Validate source directory & all required upstream inputs BEFORE touching out/
    validateUpstreamSource(srcDir);

    // Stage all outputs into a sibling directory so rename into out/ is atomic on the same filesystem
    const outParent = path.dirname(out);
    fs.mkdirSync(outParent, { recursive: true });
    stagingDir = fs.mkdtempSync(path.join(outParent, '.soulgold-sync-staging-'));

    const stageDataDir = path.join(stagingDir, 'data');
    const stageSpritesDir = path.join(stagingDir, 'sprites');
    const stageMapsDir = path.join(stagingDir, 'maps');
    fs.mkdirSync(stageDataDir, { recursive: true });
    fs.mkdirSync(stageSpritesDir, { recursive: true });
    fs.mkdirSync(stageMapsDir, { recursive: true });

    // 1. Copy docs/data/ (excluding romhack-docs.json and party-export/)
    copyDirFiltered(path.join(srcDir, 'docs/data'), stageDataDir, EXCLUDED_DATA_NAMES);

    // 2. Copy all docs/sprites/ verbatim
    copyDirFiltered(path.join(srcDir, 'docs/sprites'), stageSpritesDir);

    // 3. Copy region map PNGs
    const srcRevealedMap = path.join(srcDir, 'graphics/pokenav/region_map/fullmap_revealed.png');
    const srcFullMap = path.join(srcDir, 'graphics/pokenav/region_map/fullmap.png');
    const destRevealedMap = path.join(stageMapsDir, 'fullmap_revealed.png');
    const destFullMap = path.join(stageMapsDir, 'fullmap.png');
    fs.copyFileSync(srcRevealedMap, destRevealedMap);
    fs.copyFileSync(srcFullMap, destFullMap);

    // 4. Copy version.json verbatim to both <staging>/version.json and <staging>/data/version.json
    const srcVersion = path.join(srcDir, 'docs/version.json');
    const versionInfo = readJson(srcVersion);
    fs.copyFileSync(srcVersion, path.join(stagingDir, 'version.json'));
    fs.copyFileSync(srcVersion, path.join(stageDataDir, 'version.json'));

    // 5. Normalize trainer sprite paths (strip ?.* query strings; preserve empty sprites)
    const trainersPath = path.join(stageDataDir, 'trainers.json');
    const trainers = readJson(trainersPath);
    let strippedTrainerSprites = 0;
    const emptyTrainerSprites = [];
    for (const t of trainers) {
      if (!t.sprite) {
        emptyTrainerSprites.push(`${t.constant}:${t.difficulty}`);
        continue;
      }
      if (t.sprite.includes('?')) {
        t.sprite = stripQueryString(t.sprite);
        strippedTrainerSprites += 1;
      }
    }
    writeJson(trainersPath, trainers);

    // Load copied datasets for index generation
    const encounters = readJson(path.join(stageDataDir, 'encounters.json'));
    const species = readJson(path.join(stageDataDir, 'species.json'));
    const speciesMeta = readJson(path.join(stageDataDir, 'species-meta.json'));
    const items = readJson(path.join(stageDataDir, 'items.json'));
    const machines = readJson(path.join(stageDataDir, 'machines.json'));
    const guides = readJson(path.join(stageDataDir, 'guides.json'));

    // 6. Generate normalized indexes dynamically
    const mapRegions = buildMapRegions(srcDir, destRevealedMap);
    const locationMap = buildLocationMap(srcDir, mapRegions, encounters, trainers, items, machines);
    const gymCaps = buildGymCaps(versionInfo, trainers, guides);
    const reverseResult = buildReverseSpeciesIndex(
      versionInfo,
      species,
      speciesMeta,
      encounters,
      trainers,
      locationMap,
    );

    writeJson(path.join(stageDataDir, 'map-regions.json'), mapRegions);
    writeJson(path.join(stageDataDir, 'location-map.json'), locationMap);
    writeJson(path.join(stageDataDir, 'gym-caps.json'), gymCaps);
    writeJson(path.join(stageDataDir, 'reverse-species-index.json'), reverseResult.data);

    // Build reverse evolution index (pre-evolutions.json) for evolved species pages
    const speciesByConst = new Map(species.map((s) => [s.constant, s]));
    const preEvos = {};
    const stageDetailsDir = path.join(stageDataDir, 'species-details');
    if (fs.existsSync(stageDetailsDir)) {
      for (const file of fs.readdirSync(stageDetailsDir).sort()) {
        if (!file.endsWith('.json')) continue;
        const fromSlug = file.slice(0, -5);
        const fromSp = species.find((s) => s.slug === fromSlug);
        const detail = JSON.parse(fs.readFileSync(path.join(stageDetailsDir, file), 'utf8'));
        for (const e of detail.evolutions ?? []) {
          const targetSp = speciesByConst.get(e.target);
          if (!targetSp) continue;
          const isPlain =
            e.method === 'EVO_LEVEL' &&
            (!Array.isArray(e.conditions) || e.conditions.length === 0) &&
            /^Level \d+$/.test(e.label || '');
          const entry = {
            fromSlug,
            fromConstant: fromSp?.constant ?? '',
            fromName: fromSp?.name ?? fromSlug,
            method: e.method ?? '',
            label: e.label ?? '',
            itemName: e.itemName || undefined,
            conditions:
              Array.isArray(e.conditions) && e.conditions.length > 0 ? e.conditions : undefined,
            isSpecial: !isPlain,
          };
          const arr = preEvos[targetSp.slug] ?? (preEvos[targetSp.slug] = []);
          if (!arr.some((x) => x.fromSlug === entry.fromSlug && x.label === entry.label)) {
            arr.push(entry);
          }
        }
      }
    }
    writeJson(path.join(stageDataDir, 'pre-evolutions.json'), preEvos);

    console.log('\n=== Sync Normalization Summary ===');
    console.log(`Stripped "?..." from trainer sprites: ${strippedTrainerSprites}`);
    console.log(
      `Empty/missing trainer sprites preserved (${emptyTrainerSprites.length}): ${emptyTrainerSprites.join(', ')}`,
    );
    console.log(`Skipped encounter slots (SPECIES_NONE): ${reverseResult.stats.skippedEncounterCount}`);
    console.log(`Aliased encounter slots (Floette variants): ${reverseResult.stats.aliasedEncounterCount}`);
    console.log(`Aliased trainer party slots (Darmanitan-Galar): ${reverseResult.stats.aliasedTrainerCount}`);
    console.log(`Active aliases: ${JSON.stringify(reverseResult.data.aliases)}`);
    console.log('');

    // 7. Verify all invariants against staged output BEFORE touching out/
    verifyPublicDir(stagingDir);

    // 8. Swap staged outputs cleanly into out/ using backup+rename with rollback
    backupDir = fs.mkdtempSync(path.join(outParent, '.soulgold-sync-backup-'));
    try {
      swapStagedOutputs(stagingDir, out, backupDir, ['data', 'sprites', 'maps', 'version.json']);
    } catch (swapErr) {
      if (swapErr?.keepBackup) keepBackup = true;
      throw swapErr;
    }
    console.log(`\nSynced and verified output committed to: ${out}`);
  } finally {
    const cleanupDir = (label, dirPath) => {
      if (!dirPath) return;
      try {
        fs.rmSync(dirPath, { recursive: true, force: true });
      } catch (cleanupErr) {
        console.error(
          `Warning: failed to remove ${label} "${dirPath}": ${cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr)}`,
        );
      }
    };
    if (keepBackup) {
      console.error(`Preserving backup directory for manual recovery: ${backupDir}`);
    } else {
      cleanupDir('backup dir', backupDir);
    }
    cleanupDir('staging dir', stagingDir);
    cleanupDir('temp dir', tempDir);
  }
}

main();
