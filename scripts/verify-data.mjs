#!/usr/bin/env node
/**
 * Standalone integrity & size verifier for Soulgold Atlas synced public assets.
 * Usage: node scripts/verify-data.mjs [--dir <public-dir>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const FISHING_RATE_PATTERN = '70,30,60,20,20,40,40,15,4,1';
const VALID_RODS = new Set(['Old Rod', 'Good Rod', 'Super Rod']);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = '89504e470d0a1a0a';
  if (buf.length < 24 || buf.subarray(0, 8).toString('hex') !== sig) {
    throw new Error(`Invalid PNG header: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function walkFiles(dirPath) {
  const files = [];
  if (!fs.existsSync(dirPath)) return files;
  const stack = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    }
  }
  return files;
}

function dirStats(dirPath) {
  const files = walkFiles(dirPath);
  let bytes = 0;
  for (const file of files) {
    bytes += fs.statSync(file).size;
  }
  return { files: files.length, bytes };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kib = bytes / 1024;
  if (kib < 1024) return `${kib.toFixed(1)} KiB (${bytes.toLocaleString()} B)`;
  const mib = kib / 1024;
  return `${mib.toFixed(2)} MiB (${bytes.toLocaleString()} B)`;
}

function parseArgs(argv) {
  let publicDir = DEFAULT_PUBLIC_DIR;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) {
        throw new Error('Missing or invalid value for --dir');
      }
      publicDir = path.resolve(value);
      i += 1;
    } else {
      throw new Error(`Unknown or unexpected argument: ${arg}`);
    }
  }
  return { publicDir };
}

function parseFaqSoftCaps(guides) {
  const faq = guides.find((g) => g.slug === 'faq');
  if (!faq || typeof faq.content !== 'string') return [];
  const sectionMatch = /###\s*Level caps\?\s*([\s\S]*?)(?:\n###|$)/i.exec(faq.content);
  if (!sectionMatch) return [];
  const nums = sectionMatch[1].match(/\b\d+\b/g) ?? [];
  return nums
    .map((n) => Number.parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 100);
}

function normalizeSpritePath(raw) {
  return raw.split('?')[0].replace(/^\/+/, '');
}

export function verifyPublicDir(publicDir = DEFAULT_PUBLIC_DIR, { quiet = false } = {}) {
  const errors = [];
  const check = (cond, msg) => {
    if (!cond) errors.push(msg);
  };

  const dataDir = path.join(publicDir, 'data');
  const spritesDir = path.join(publicDir, 'sprites');
  const mapsDir = path.join(publicDir, 'maps');

  check(fs.existsSync(dataDir), `Missing directory: ${dataDir}`);
  check(fs.existsSync(spritesDir), `Missing directory: ${spritesDir}`);
  check(fs.existsSync(mapsDir), `Missing directory: ${mapsDir}`);

  if (errors.length > 0) {
    throw new Error(`Verification failed:\n- ${errors.join('\n- ')}`);
  }

  // 1. Excluded upstream bundles MUST be absent
  check(
    !fs.existsSync(path.join(dataDir, 'romhack-docs.json')),
    'Excluded file exists: public/data/romhack-docs.json',
  );
  check(
    !fs.existsSync(path.join(dataDir, 'party-export')),
    'Excluded directory exists: public/data/party-export/',
  );

  // 2. Version files
  const rootVersionPath = path.join(publicDir, 'version.json');
  const dataVersionPath = path.join(dataDir, 'version.json');
  check(fs.existsSync(rootVersionPath), 'Missing public/version.json');
  check(fs.existsSync(dataVersionPath), 'Missing public/data/version.json');
  let rootVersion = null;
  if (fs.existsSync(rootVersionPath) && fs.existsSync(dataVersionPath)) {
    rootVersion = readJson(rootVersionPath);
    const dataVersion = readJson(dataVersionPath);
    check(
      typeof rootVersion?.latestVersion === 'string' && rootVersion.latestVersion.length > 0,
      'Invalid latestVersion in public/version.json',
    );
    check(
      JSON.stringify(rootVersion) === JSON.stringify(dataVersion),
      `version.json mismatch: root=${JSON.stringify(rootVersion)} vs data=${JSON.stringify(dataVersion)}`,
    );
  }

  // 3. Map assets & PNG IHDR checks
  const fullMapRevealedPath = path.join(mapsDir, 'fullmap_revealed.png');
  const fullMapPath = path.join(mapsDir, 'fullmap.png');
  check(fs.existsSync(fullMapRevealedPath), 'Missing public/maps/fullmap_revealed.png');
  check(fs.existsSync(fullMapPath), 'Missing public/maps/fullmap.png');
  let mapImgDims = null;
  if (fs.existsSync(fullMapRevealedPath)) {
    mapImgDims = readPngDimensions(fullMapRevealedPath);
    check(
      mapImgDims.width === 512 && mapImgDims.height === 512,
      `Unexpected fullmap_revealed.png size: ${mapImgDims.width}x${mapImgDims.height}`,
    );
  }

  // 4. Directory file counts
  const speciesDetailsDir = path.join(dataDir, 'species-details');
  const moveLearnersDir = path.join(dataDir, 'move-learners');
  const speciesDetailsFiles = walkFiles(speciesDetailsDir).filter((f) => f.endsWith('.json'));
  const moveLearnersFiles = walkFiles(moveLearnersDir).filter((f) => f.endsWith('.json'));
  const spriteFiles = walkFiles(spritesDir);

  check(
    speciesDetailsFiles.length === 959,
    `Expected 959 files in species-details/, got ${speciesDetailsFiles.length}`,
  );
  check(
    moveLearnersFiles.length === 848,
    `Expected 848 files in move-learners/, got ${moveLearnersFiles.length}`,
  );
  check(
    spriteFiles.length === 2610,
    `Expected 2,610 files in sprites/, got ${spriteFiles.length}`,
  );

  // Load JSON datasets
  const mapRegions = readJson(path.join(dataDir, 'map-regions.json'));
  const locationMap = readJson(path.join(dataDir, 'location-map.json'));
  const gymCaps = readJson(path.join(dataDir, 'gym-caps.json'));
  const reverseIndex = readJson(path.join(dataDir, 'reverse-species-index.json'));
  const species = readJson(path.join(dataDir, 'species.json'));
  const speciesMeta = readJson(path.join(dataDir, 'species-meta.json'));
  const encounters = readJson(path.join(dataDir, 'encounters.json'));
  const trainers = readJson(path.join(dataDir, 'trainers.json'));
  const items = readJson(path.join(dataDir, 'items.json'));
  const machines = readJson(path.join(dataDir, 'machines.json'));
  const frontier = readJson(path.join(dataDir, 'frontier.json'));
  const ui = readJson(path.join(dataDir, 'ui.json'));
  const partyLinks = readJson(path.join(dataDir, 'party-links.json'));
  const guides = readJson(path.join(dataDir, 'guides.json'));
  const abilityUsage = readJson(path.join(dataDir, 'ability-usage.json'));

  const speciesByConstant = new Map(species.map((s) => [s.constant, s]));

  // 5. Verify map-regions.json
  check(mapRegions.width === 28, `map-regions width expected 28, got ${mapRegions.width}`);
  check(mapRegions.height === 15, `map-regions height expected 15, got ${mapRegions.height}`);
  check(mapRegions.tileSize === 8, `map-regions tileSize expected 8, got ${mapRegions.tileSize}`);
  check(
    mapRegions.image?.src === 'maps/fullmap_revealed.png',
    `map-regions image.src unexpected: ${mapRegions.image?.src}`,
  );
  if (mapImgDims) {
    check(
      mapRegions.image?.width === mapImgDims.width &&
        mapRegions.image?.height === mapImgDims.height,
      `map-regions image dims mismatch PNG header`,
    );
  }
  check(
    mapRegions.image?.offsetX === 1 && mapRegions.image?.offsetY === 1,
    `map-regions image offset expected (1,1)`,
  );
  check(
    mapRegions.image?.crop?.x === 8 &&
      mapRegions.image?.crop?.y === 8 &&
      mapRegions.image?.crop?.w === 224 &&
      mapRegions.image?.crop?.h === 120,
    `map-regions crop unexpected: ${JSON.stringify(mapRegions.image?.crop)}`,
  );

  const validRegionIds = new Set();
  const seenCells = new Set();
  let totalGridCells = 0;

  check(
    mapRegions.regions.length === 69,
    `Expected 69 grid MAPSEC_* regions, got ${mapRegions.regions.length}`,
  );
  for (const r of mapRegions.regions) {
    check(r.id.startsWith('MAPSEC_'), `Grid region id must start with MAPSEC_: ${r.id}`);
    check(!validRegionIds.has(r.id), `Duplicate region ID: ${r.id}`);
    check(r.kind === 'grid', `Grid region ${r.id} has kind=${r.kind}`);
    check(typeof r.name === 'string' && r.name.length > 0, `Grid region ${r.id} missing name`);
    check(Array.isArray(r.cells) && r.cells.length > 0, `Grid region ${r.id} has no cells`);
    validRegionIds.add(r.id);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of r.cells) {
      check(
        c.x >= 0 && c.x < 28 && c.y >= 0 && c.y < 15,
        `Cell out of bounds in ${r.id}: (${c.x},${c.y})`,
      );
      const cellKey = `${c.x},${c.y}`;
      check(!seenCells.has(cellKey), `Duplicate grid cell (${cellKey}) claimed by ${r.id}`);
      seenCells.add(cellKey);
      totalGridCells += 1;
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    }
    check(
      r.bbox.x === minX &&
        r.bbox.y === minY &&
        r.bbox.w === maxX - minX + 1 &&
        r.bbox.h === maxY - minY + 1,
      `bbox mismatch for ${r.id}: got ${JSON.stringify(r.bbox)}`,
    );
    check(
      r.labelPos &&
        typeof r.labelPos.x === 'number' &&
        typeof r.labelPos.y === 'number' &&
        Number.isFinite(r.labelPos.x) &&
        Number.isFinite(r.labelPos.y) &&
        r.labelPos.x >= 0 &&
        r.labelPos.x <= mapRegions.width &&
        r.labelPos.y >= 0 &&
        r.labelPos.y <= mapRegions.height,
      `labelPos out of bounds for ${r.id}: ${JSON.stringify(r.labelPos)}`,
    );
  }
  check(totalGridCells === 135, `Expected 135 non-NONE grid cells, got ${totalGridCells}`);

  check(
    mapRegions.offMap.length === 9,
    `Expected 9 OFFMAP_* regions, got ${mapRegions.offMap.length}`,
  );
  const offMapIdSet = new Set();
  for (const r of mapRegions.offMap) {
    check(r.id.startsWith('OFFMAP_'), `Off-map region id must start with OFFMAP_: ${r.id}`);
    check(!validRegionIds.has(r.id), `Duplicate region ID: ${r.id}`);
    check(r.kind === 'offmap', `Off-map region ${r.id} has kind=${r.kind}`);
    check(typeof r.name === 'string' && r.name.length > 0, `Off-map region ${r.id} missing name`);
    validRegionIds.add(r.id);
    offMapIdSet.add(r.id);
  }

  // 6. Verify encounters.json
  check(encounters.length === 132, `Expected 132 encounter areas, got ${encounters.length}`);
  const encounterMaps = new Set();
  const displayNameToMaps = new Map();
  let timeVariantCount = 0;
  let fishingTableCount = 0;
  let speciesNoneCount = 0;
  let forwardEncounterMonCount = 0;
  const floetteVariantsSeen = new Set();
  const expectedSkippedSlots = [];
  const expectedEncounterRefs = new Map();
  const rodForSlot = (idx) => (idx < 2 ? 'Old Rod' : idx < 5 ? 'Good Rod' : 'Super Rod');
  const addMultiset = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);

  for (const area of encounters) {
    check(!encounterMaps.has(area.map), `Duplicate encounter map constant: ${area.map}`);
    encounterMaps.add(area.map);
    const list = displayNameToMaps.get(area.name) ?? [];
    list.push(area.map);
    displayNameToMaps.set(area.name, list);
    if (area.hasTimeVariants) timeVariantCount += 1;

    for (const variant of area.variants) {
      for (const method of variant.methods) {
        if (method.key === 'fishing_mons') {
          fishingTableCount += 1;
          const rates = method.mons.map((m) => m.rate);
          const sum = rates.reduce((a, b) => a + b, 0);
          check(
            sum === 300,
            `fishing_mons rate sum expected 300 in ${area.map} (${variant.time}), got ${sum}`,
          );
          check(
            rates.join(',') === FISHING_RATE_PATTERN,
            `fishing_mons rate pattern mismatch in ${area.map} (${variant.time}): ${rates.join(',')}`,
          );
        }
        method.mons.forEach((mon, idx) => {
          if (!mon.hasSpecies || mon.species === 'SPECIES_NONE') {
            speciesNoneCount += 1;
            expectedSkippedSlots.push({
              map: area.map,
              time: variant.time,
              method: method.method,
              species: mon.species,
            });
            return;
          }
          forwardEncounterMonCount += 1;
          let targetConstant = mon.species;
          let variantSpecies = null;
          let variantSprite = null;
          if (!speciesByConstant.has(mon.species)) {
            const alias = reverseIndex.aliases?.[mon.species];
            check(
              Boolean(alias && speciesByConstant.has(alias)),
              `Unresolved encounter species ${mon.species} in ${area.map}`,
            );
            if (mon.species.startsWith('SPECIES_FLOETTE_')) {
              floetteVariantsSeen.add(mon.species);
            }
            if (alias && speciesByConstant.has(alias)) {
              targetConstant = alias;
              variantSpecies = mon.species;
              variantSprite = mon.sprite ? mon.sprite.split('?')[0] : null;
            }
          }
          const encEntry = locationMap.encounters?.[area.map];
          const refKey = JSON.stringify([
            targetConstant,
            area.map,
            encEntry?.regionId ?? null,
            variant.time,
            method.method,
            method.key === 'fishing_mons' ? rodForSlot(idx) : null,
            mon.minLevel,
            mon.maxLevel,
            mon.rate,
            variantSpecies,
            variantSprite,
          ]);
          addMultiset(expectedEncounterRefs, refKey);
        });
      }
    }
  }

  const actualDuplicateNames = [...displayNameToMaps.entries()].filter(([, maps]) => maps.length > 1);
  check(
    actualDuplicateNames.length === 3,
    `Expected 3 duplicate encounter display names, got ${actualDuplicateNames.length}`,
  );
  check(
    timeVariantCount === 10,
    `Expected 10 hasTimeVariants=true areas, got ${timeVariantCount}`,
  );
  check(fishingTableCount === 70, `Expected 70 fishing_mons tables, got ${fishingTableCount}`);
  check(speciesNoneCount === 3, `Expected 3 SPECIES_NONE slots, got ${speciesNoneCount}`);
  check(
    floetteVariantsSeen.size === 4,
    `Expected 4 aliased Floette variants, got ${floetteVariantsSeen.size}`,
  );

  // 7. Verify trainers.json
  check(trainers.length === 441, `Expected 441 trainers, got ${trainers.length}`);
  let normalCount = 0;
  let hardCount = 0;
  const trainerKeySet = new Set();
  const trainersByKey = new Map();
  const trainerLocations = new Map();
  let emptyTrainerSprites = 0;
  let trainerQuerySprites = 0;
  let totalPartyMons = 0;
  let aliasedPartyMons = 0;
  const expectedTrainerRefs = new Map();

  for (const t of trainers) {
    if (t.difficulty === 'Normal') normalCount += 1;
    else if (t.difficulty === 'Hard') hardCount += 1;
    else errors.push(`Unexpected trainer difficulty: ${t.constant} -> ${t.difficulty}`);

    const key = `${t.constant}:${t.difficulty}`;
    check(!trainerKeySet.has(key), `Duplicate trainer key: ${key}`);
    trainerKeySet.add(key);
    trainersByKey.set(key, t);

    check(
      Array.isArray(t.locations) && t.locations.length === 1,
      `Trainer ${key} expected exactly 1 location`,
    );
    const loc = t.locations[0];
    trainerLocations.set(loc, (trainerLocations.get(loc) ?? 0) + 1);

    if (!t.sprite) {
      emptyTrainerSprites += 1;
    } else if (t.sprite.includes('?')) {
      trainerQuerySprites += 1;
    }

    const trLocEntry = locationMap.trainers?.[loc];
    t.party.forEach((mon, partyIndex) => {
      totalPartyMons += 1;
      let targetConstant = null;
      if (mon.constant && speciesByConstant.has(mon.constant)) {
        targetConstant = mon.constant;
      } else {
        const aliasTarget =
          (mon.constant && reverseIndex.aliases?.[mon.constant]) ||
          reverseIndex.aliases?.[mon.name];
        if (aliasTarget && speciesByConstant.has(aliasTarget)) {
          aliasedPartyMons += 1;
          targetConstant = aliasTarget;
        } else {
          errors.push(`Unresolved party mon in ${key}: constant="${mon.constant}" name="${mon.name}"`);
        }
      }
      if (targetConstant) {
        expectedTrainerRefs.set(`${key}|${partyIndex}`, {
          targetConstant,
          key,
          constant: t.constant,
          difficulty: t.difficulty,
          location: loc,
          regionId: trLocEntry?.regionId ?? null,
          level: mon.level,
          partyIndex,
        });
      }
    });
  }

  check(normalCount === 354, `Expected 354 Normal trainers, got ${normalCount}`);
  check(hardCount === 87, `Expected 87 Hard trainers, got ${hardCount}`);
  check(trainerKeySet.size === 441, `Expected 441 unique trainer keys, got ${trainerKeySet.size}`);
  check(
    trainerLocations.size === 93,
    `Expected 93 unique trainer locations, got ${trainerLocations.size}`,
  );
  check(
    trainerQuerySprites === 0,
    `Found ${trainerQuerySprites} trainer sprite paths still containing "?" query strings`,
  );
  check(totalPartyMons === 1528, `Expected 1,528 party mons, got ${totalPartyMons}`);

  // 8. Verify location-map.json
  const locEncKeys = Object.keys(locationMap.encounters ?? {});
  check(locEncKeys.length === 132, `location-map encounters expected 132, got ${locEncKeys.length}`);
  for (const mapConst of encounterMaps) {
    const entry = locationMap.encounters[mapConst];
    check(Boolean(entry), `Missing encounter mapping in location-map.json: ${mapConst}`);
    if (entry) {
      check(
        validRegionIds.has(entry.regionId),
        `Invalid regionId ${entry.regionId} for encounter ${mapConst}`,
      );
    }
  }
  for (const mapConst of locEncKeys) {
    check(encounterMaps.has(mapConst), `Orphan encounter in location-map.json: ${mapConst}`);
  }

  const locTrKeys = Object.keys(locationMap.trainers ?? {});
  check(locTrKeys.length === 93, `location-map trainers expected 93, got ${locTrKeys.length}`);
  let locTrainerCountSum = 0;
  for (const [loc, count] of trainerLocations.entries()) {
    const entry = locationMap.trainers[loc];
    check(Boolean(entry), `Missing trainer location in location-map.json: ${loc}`);
    if (entry) {
      check(
        validRegionIds.has(entry.regionId),
        `Invalid regionId ${entry.regionId} for trainer location "${loc}"`,
      );
      check(
        entry.trainerCount === count,
        `Trainer count mismatch for "${loc}": map=${entry.trainerCount} vs actual=${count}`,
      );
      locTrainerCountSum += entry.trainerCount;
    }
  }
  for (const loc of locTrKeys) {
    check(trainerLocations.has(loc), `Orphan trainer location in location-map.json: ${loc}`);
  }
  check(locTrainerCountSum === 441, `location-map trainerCount sum expected 441, got ${locTrainerCountSum}`);

  check(
    Array.isArray(locationMap.offMapIds) &&
      locationMap.offMapIds.length === offMapIdSet.size &&
      locationMap.offMapIds.every((id) => offMapIdSet.has(id)),
    'location-map.offMapIds does not match map-regions.offMap',
  );
  check(
    Array.isArray(locationMap.duplicates) && locationMap.duplicates.length === 3,
    `location-map.duplicates expected 3 groups, got ${locationMap.duplicates?.length}`,
  );
  for (const [displayName, maps] of actualDuplicateNames) {
    const found = locationMap.duplicates.find((d) => d.displayName === displayName);
    check(Boolean(found), `location-map.duplicates missing "${displayName}"`);
    if (found) {
      const sortedA = [...maps].sort().join(',');
      const sortedB = [...found.maps].sort().join(',');
      check(sortedA === sortedB, `Duplicate group mismatch for "${displayName}"`);
    }
  }

  // Items / Wild held item exclusion check
  const wildHeldSpeciesNames = new Set();
  const nonWildHeldLocations = new Set();
  let actualWildHeldCount = 0;
  for (const rec of [...items, ...machines]) {
    for (const loc of rec.locations ?? []) {
      const src = (loc.source ?? '').toLowerCase();
      if (src.startsWith('wild held item')) {
        actualWildHeldCount += 1;
        wildHeldSpeciesNames.add(loc.map);
      } else {
        nonWildHeldLocations.add(loc.map);
      }
    }
  }
  check(
    locationMap.items?.excludedWildHeldCount === actualWildHeldCount,
    `excludedWildHeldCount mismatch: got ${locationMap.items?.excludedWildHeldCount}, expected ${actualWildHeldCount}`,
  );
  const unmappedGlobalSet = new Set(locationMap.items?.unmappedGlobal ?? []);
  for (const [name, mapping] of Object.entries(locationMap.items?.mapped ?? {})) {
    check(
      !wildHeldSpeciesNames.has(name) || nonWildHeldLocations.has(name),
      `Wild held item species leaked into items.mapped: "${name}"`,
    );
    check(
      validRegionIds.has(mapping.regionId),
      `Invalid regionId ${mapping.regionId} for item location "${name}"`,
    );
    check(
      nonWildHeldLocations.has(name),
      `Orphan item location in items.mapped: "${name}"`,
    );
  }
  for (const locName of nonWildHeldLocations) {
    check(
      Boolean(locationMap.items?.mapped?.[locName]) || unmappedGlobalSet.has(locName),
      `Unaccounted item/machine location string: "${locName}"`,
    );
  }

  // Check verified Battle Pyramid Lobby routing (warps to MAP_VAJRA_DESERT_WEST_2)
  const pyramidLobbyMapping = locationMap.items?.mapped?.['Battle Frontier Battle Pyramid Lobby'];
  check(
    pyramidLobbyMapping?.regionId === 'MAPSEC_VAJRA_DESERT_WEST',
    `Battle Frontier Battle Pyramid Lobby must map to MAPSEC_VAJRA_DESERT_WEST, got ${pyramidLobbyMapping?.regionId ?? 'missing/unmapped'}`,
  );

  // Cross-check locationMap.regions[id] summary arrays & counts
  const expectedRegionEncs = new Map();
  const expectedRegionTrLocs = new Map();
  const expectedRegionTrCount = new Map();
  const expectedRegionItems = new Map();
  for (const id of validRegionIds) {
    expectedRegionEncs.set(id, []);
    expectedRegionTrLocs.set(id, []);
    expectedRegionTrCount.set(id, 0);
    expectedRegionItems.set(id, []);
  }
  for (const enc of Object.values(locationMap.encounters ?? {})) {
    if (expectedRegionEncs.has(enc.regionId)) {
      expectedRegionEncs.get(enc.regionId).push(enc.map);
    }
  }
  for (const tr of Object.values(locationMap.trainers ?? {})) {
    if (expectedRegionTrLocs.has(tr.regionId)) {
      expectedRegionTrLocs.get(tr.regionId).push(tr.location);
      expectedRegionTrCount.set(
        tr.regionId,
        expectedRegionTrCount.get(tr.regionId) + (tr.trainerCount ?? 0),
      );
    }
  }
  for (const it of Object.values(locationMap.items?.mapped ?? {})) {
    if (expectedRegionItems.has(it.regionId)) {
      expectedRegionItems.get(it.regionId).push(it.displayName);
    }
  }
  const actualRegionKeys = Object.keys(locationMap.regions ?? {});
  for (const id of actualRegionKeys) {
    check(validRegionIds.has(id), `Orphan region summary in location-map.regions: ${id}`);
  }
  for (const id of validRegionIds) {
    const summary = locationMap.regions?.[id];
    check(Boolean(summary), `Missing region summary in location-map.regions: ${id}`);
    if (!summary) continue;
    const expEnc = [...expectedRegionEncs.get(id)].sort();
    const actEnc = [...(summary.encounterMaps ?? [])].sort();
    check(
      JSON.stringify(expEnc) === JSON.stringify(actEnc),
      `location-map.regions.${id}.encounterMaps mismatch: got ${JSON.stringify(actEnc)}, expected ${JSON.stringify(expEnc)}`,
    );
    const expTrLoc = [...expectedRegionTrLocs.get(id)].sort();
    const actTrLoc = [...(summary.trainerLocations ?? [])].sort();
    check(
      JSON.stringify(expTrLoc) === JSON.stringify(actTrLoc),
      `location-map.regions.${id}.trainerLocations mismatch: got ${JSON.stringify(actTrLoc)}, expected ${JSON.stringify(expTrLoc)}`,
    );
    const expTrCount = expectedRegionTrCount.get(id);
    check(
      summary.trainerCount === expTrCount,
      `location-map.regions.${id}.trainerCount mismatch: got ${summary.trainerCount}, expected ${expTrCount}`,
    );
    const expItems = [...expectedRegionItems.get(id)].sort();
    const actItems = [...(summary.itemLocationNames ?? [])].sort();
    check(
      JSON.stringify(expItems) === JSON.stringify(actItems),
      `location-map.regions.${id}.itemLocationNames mismatch: got ${JSON.stringify(actItems)}, expected ${JSON.stringify(expItems)}`,
    );
  }

  // 9. Verify gym-caps.json ace levels against trainers.json & softCapsFromFaq against guides.json
  const aceOf = (constant, difficulty) => {
    const t = trainersByKey.get(`${constant}:${difficulty}`);
    check(Boolean(t), `gym-caps references missing trainer ${constant}:${difficulty}`);
    if (!t) return null;
    return Math.max(...t.party.map((p) => p.level));
  };

  check(gymCaps.badges.length === 8, `Expected 8 badge entries, got ${gymCaps.badges.length}`);
  const expectedSoftCaps = parseFaqSoftCaps(guides);
  check(
    Array.isArray(gymCaps.softCapsFromFaq) && gymCaps.softCapsFromFaq.length > 0,
    'gym-caps.softCapsFromFaq is empty',
  );
  check(
    JSON.stringify(gymCaps.softCapsFromFaq) === JSON.stringify(expectedSoftCaps),
    `gym-caps.softCapsFromFaq mismatch vs guides.json FAQ: got ${JSON.stringify(gymCaps.softCapsFromFaq)}, expected ${JSON.stringify(expectedSoftCaps)}`,
  );
  for (const badge of gymCaps.badges) {
    const faqIdx = badge.slot === 8 ? 8 : badge.slot - 1;
    const expectedFaqCap = expectedSoftCaps[faqIdx] ?? null;
    check(
      (badge.faqSoftCap ?? null) === expectedFaqCap,
      `Badge #${badge.slot} faqSoftCap mismatch: got ${badge.faqSoftCap}, expected ${expectedFaqCap}`,
    );
    if (badge.kind === 'fixed') {
      const nAce = aceOf(badge.constant, 'Normal');
      const hAce = aceOf(badge.constant, 'Hard');
      check(
        badge.normalAce === nAce && badge.hardAce === hAce,
        `Badge #${badge.slot} (${badge.constant}) ace mismatch: got ${badge.normalAce}/${badge.hardAce}, actual ${nAce}/${hAce}`,
      );
    } else if (badge.kind === 'scaled') {
      const tier = gymCaps.scaledPool.tiers.find((t) => t.slot === badge.slot);
      check(Boolean(tier), `Missing scaledPool tier for badge slot #${badge.slot}`);
      if (tier) {
        let maxN = 0;
        let maxH = 0;
        for (const leader of tier.leaders) {
          const nAce = aceOf(leader.constant, 'Normal');
          const hAce = aceOf(leader.constant, 'Hard');
          check(
            leader.normalAce === nAce && leader.hardAce === hAce,
            `Scaled leader ${leader.constant} ace mismatch: got ${leader.normalAce}/${leader.hardAce}, actual ${nAce}/${hAce}`,
          );
          if (nAce != null && nAce > maxN) maxN = nAce;
          if (hAce != null && hAce > maxH) maxH = hAce;
        }
        check(
          tier.normalMax === maxN && tier.hardMax === maxH,
          `Scaled tier #${tier.slot} max mismatch: got ${tier.normalMax}/${tier.hardMax}, actual ${maxN}/${maxH}`,
        );
        check(
          badge.normalAce === maxN && badge.hardAce === maxH,
          `Badge #${badge.slot} scaled ace mismatch: got ${badge.normalAce}/${badge.hardAce}, actual ${maxN}/${maxH}`,
        );
      }
    }
  }
  for (const step of gymCaps.postBadge) {
    const nAce = aceOf(step.constant, 'Normal');
    const hAce = aceOf(step.constant, 'Hard');
    check(
      step.normalAce === nAce && step.hardAce === hAce,
      `Post-badge ${step.constant} ace mismatch: got ${step.normalAce}/${step.hardAce}, actual ${nAce}/${hAce}`,
    );
  }

  // 10. Verify reverse-species-index.json
  const revSpeciesKeys = Object.keys(reverseIndex.species ?? {});
  check(
    revSpeciesKeys.length === 959,
    `reverse-species-index species expected 959, got ${revSpeciesKeys.length}`,
  );
  const sortSkipped = (list) =>
    [...(list ?? [])]
      .map((s) => JSON.stringify([s?.map, s?.time, s?.method, s?.species]))
      .sort();
  check(
    reverseIndex.skippedEncounterSlots?.length === 3,
    `Expected 3 skippedEncounterSlots, got ${reverseIndex.skippedEncounterSlots?.length}`,
  );
  check(
    JSON.stringify(sortSkipped(reverseIndex.skippedEncounterSlots)) ===
      JSON.stringify(sortSkipped(expectedSkippedSlots)),
    `skippedEncounterSlots mismatch vs encounters.json SPECIES_NONE slots`,
  );

  let revEncounterTotal = 0;
  let revTrainerTotal = 0;
  let revFloetteVariantLinks = 0;
  const evoGroups = reverseIndex.dupesGroups?.evoGroups ?? {};
  const dexGroups = reverseIndex.dupesGroups?.dexGroups ?? {};
  const evoSeen = new Set();
  const dexSeen = new Set();
  const actualEncounterRefs = new Map();
  const seenReverseTrainerSlots = new Set();

  for (const sp of species) {
    const entry = reverseIndex.species[sp.constant];
    check(Boolean(entry), `reverse-species-index missing ${sp.constant}`);
    if (!entry) continue;

    check(entry.slug === sp.slug, `slug mismatch for ${sp.constant}`);
    check(entry.dex === sp.dex, `dex mismatch for ${sp.constant}`);
    check(
      Array.isArray(evoGroups[entry.evoGroupId]) &&
        evoGroups[entry.evoGroupId].includes(sp.constant),
      `Invalid evoGroupId ${entry.evoGroupId} for ${sp.constant}`,
    );
    check(
      Array.isArray(dexGroups[entry.dexGroupId]) &&
        dexGroups[entry.dexGroupId].includes(sp.constant),
      `Invalid dexGroupId ${entry.dexGroupId} for ${sp.constant}`,
    );
    evoSeen.add(sp.constant);
    dexSeen.add(sp.constant);

    for (const encRef of entry.encounters) {
      revEncounterTotal += 1;
      const locEnc = locationMap.encounters?.[encRef.map];
      check(
        Boolean(locEnc),
        `reverse-species-index encounter ref ${sp.constant} references missing map ${encRef.map}`,
      );
      if (locEnc) {
        check(
          encRef.regionId === locEnc.regionId,
          `reverse-species-index encounter ref ${sp.constant} at ${encRef.map} has regionId=${encRef.regionId}, expected ${locEnc.regionId}`,
        );
      }
      if (encRef.method === 'Fishing Mons') {
        check(
          VALID_RODS.has(encRef.rod),
          `Missing/invalid fishing rod on ${sp.constant} at ${encRef.map}: ${encRef.rod}`,
        );
      }
      if (encRef.variantSpecies) {
        revFloetteVariantLinks += 1;
        check(
          Boolean(encRef.variantSprite),
          `variantSpecies ${encRef.variantSpecies} missing variantSprite`,
        );
      }
      const refKey = JSON.stringify([
        sp.constant,
        encRef.map,
        encRef.regionId,
        encRef.time,
        encRef.method,
        encRef.rod ?? null,
        encRef.minLevel,
        encRef.maxLevel,
        encRef.rate,
        encRef.variantSpecies ?? null,
        encRef.variantSprite ?? null,
      ]);
      addMultiset(actualEncounterRefs, refKey);
    }

    for (const trRef of entry.trainers) {
      revTrainerTotal += 1;
      const slotKey = `${trRef.key}|${trRef.partyIndex}`;
      check(
        !seenReverseTrainerSlots.has(slotKey),
        `Duplicate reverse-species-index trainer link: ${slotKey}`,
      );
      seenReverseTrainerSlots.add(slotKey);

      const expectedTr = expectedTrainerRefs.get(slotKey);
      check(
        Boolean(trainersByKey.has(trRef.key) && expectedTr),
        `reverse-species-index trainer ref ${sp.constant} references invalid trainer slot ${slotKey}`,
      );
      const locTr = locationMap.trainers?.[trRef.location];
      check(
        Boolean(locTr),
        `reverse-species-index trainer ref ${sp.constant} references missing location "${trRef.location}"`,
      );
      if (expectedTr) {
        check(
          expectedTr.targetConstant === sp.constant &&
            expectedTr.constant === trRef.constant &&
            expectedTr.difficulty === trRef.difficulty &&
            expectedTr.location === trRef.location &&
            expectedTr.regionId === trRef.regionId &&
            expectedTr.level === trRef.level,
          `reverse-species-index trainer ref mismatch for ${slotKey} under ${sp.constant}`,
        );
      }
    }
  }

  let encRefMismatches = 0;
  for (const [refKey, expCount] of expectedEncounterRefs.entries()) {
    if ((actualEncounterRefs.get(refKey) ?? 0) !== expCount) {
      encRefMismatches += 1;
    }
  }
  for (const [refKey, actCount] of actualEncounterRefs.entries()) {
    if ((expectedEncounterRefs.get(refKey) ?? 0) !== actCount) {
      encRefMismatches += 1;
    }
  }
  check(
    encRefMismatches === 0,
    `reverse-species-index encounter link multiset mismatch (${encRefMismatches} differing entries)`,
  );
  check(
    seenReverseTrainerSlots.size === expectedTrainerRefs.size,
    `reverse-species-index trainer slot coverage mismatch: got ${seenReverseTrainerSlots.size}, expected ${expectedTrainerRefs.size}`,
  );
  check(
    revEncounterTotal === forwardEncounterMonCount,
    `Reverse encounter count mismatch: reverse=${revEncounterTotal}, forward=${forwardEncounterMonCount}`,
  );
  check(
    revTrainerTotal === totalPartyMons,
    `Reverse trainer party count mismatch: reverse=${revTrainerTotal}, forward=${totalPartyMons}`,
  );
  check(
    revFloetteVariantLinks === 4,
    `Expected 4 Floette variant links with variantSpecies+variantSprite, got ${revFloetteVariantLinks}`,
  );
  check(
    evoSeen.size === 959 && dexSeen.size === 959,
    `Dupes group coverage incomplete: evo=${evoSeen.size}, dex=${dexSeen.size}`,
  );

  // Verify all species-meta edges respect evoGroupId & dexGroupId
  for (const [src, edges] of Object.entries(speciesMeta.speciesEvolutions ?? {})) {
    const srcEntry = reverseIndex.species[src];
    if (!srcEntry) continue;
    for (const edge of edges) {
      const tgtEntry = reverseIndex.species[edge.target];
      if (!tgtEntry) continue;
      check(
        srcEntry.evoGroupId === tgtEntry.evoGroupId,
        `Evolution edge ${src} -> ${edge.target} split across evoGroupIds`,
      );
      check(
        srcEntry.dexGroupId === tgtEntry.dexGroupId,
        `Evolution edge ${src} -> ${edge.target} split across dexGroupIds`,
      );
    }
  }
  for (const mega of speciesMeta.megaEvolutions ?? []) {
    const srcEntry = reverseIndex.species[mega.source];
    const tgtEntry = reverseIndex.species[mega.target];
    if (!srcEntry || !tgtEntry) continue;
    check(
      srcEntry.evoGroupId === tgtEntry.evoGroupId,
      `Mega edge ${mega.source} -> ${mega.target} split across evoGroupIds`,
    );
    check(
      srcEntry.dexGroupId === tgtEntry.dexGroupId,
      `Mega edge ${mega.source} -> ${mega.target} split across dexGroupIds`,
    );
  }

  // 11. Full sprite existence & query-string absence audit
  const referencedSprites = new Set();
  const queryStringFields = [];
  const addSprite = (raw, fieldLabel) => {
    if (!raw || typeof raw !== 'string') return;
    if (raw.includes('?')) {
      queryStringFields.push(`${fieldLabel}: ${raw}`);
    }
    referencedSprites.add(normalizeSpritePath(raw));
  };

  for (const sp of species) addSprite(sp.sprite, `species[${sp.constant}].sprite`);
  for (const file of speciesDetailsFiles) {
    const sd = readJson(file);
    addSprite(sd.shinySprite, `species-details/${path.basename(file)}.shinySprite`);
  }
  for (const area of encounters) {
    for (const v of area.variants) {
      for (const m of v.methods) {
        for (const mon of m.mons) {
          addSprite(mon.sprite, `encounters[${area.map}].${v.time}.${m.key}.sprite`);
        }
      }
    }
  }
  for (const t of trainers) {
    const tKey = `${t.constant}:${t.difficulty}`;
    addSprite(t.sprite, `trainers[${tKey}].sprite`);
    for (const mon of t.party) {
      addSprite(mon.sprite, `trainers[${tKey}].party.sprite`);
      addSprite(mon.itemIcon, `trainers[${tKey}].party.itemIcon`);
    }
  }
  for (const it of items) {
    addSprite(it.itemIcon, `items[${it.name ?? it.constant ?? '?'}].itemIcon`);
    if (Array.isArray(it.itemIcons)) {
      const itemLabel = it.name ?? it.constant ?? '?';
      for (const icon of it.itemIcons) {
        const src = typeof icon === 'string' ? icon : icon?.src;
        if (typeof src !== 'string' || src.trim().length === 0) {
          errors.push(`Invalid or missing src in items[${itemLabel}].itemIcons`);
          continue;
        }
        addSprite(src, `items[${itemLabel}].itemIcons`);
      }
    }
  }
  for (const frSp of Object.values(frontier.species ?? {})) {
    addSprite(frSp.sprite, 'frontier.species.sprite');
  }
  for (const frItem of Object.values(frontier.items ?? {})) {
    addSprite(frItem.icon, 'frontier.items.icon');
  }
  for (const p of Object.values(ui.typeIcons ?? {})) addSprite(p, 'ui.typeIcons');
  for (const p of Object.values(ui.categoryIcons ?? {})) addSprite(p, 'ui.categoryIcons');
  for (const p of Object.values(ui.uiIcons ?? {})) addSprite(p, 'ui.uiIcons');
  for (const [, arr] of Object.entries(partyLinks.species ?? {})) {
    if (Array.isArray(arr)) addSprite(arr[1], 'party-links.species');
  }
  for (const [, arr] of Object.entries(partyLinks.items ?? {})) {
    if (Array.isArray(arr)) addSprite(arr[1], 'party-links.items');
  }
  for (const [abilityKey, usage] of Object.entries(abilityUsage ?? {})) {
    for (const group of ['base', 'innate']) {
      for (const mon of usage?.[group] ?? []) {
        addSprite(mon.sprite, `ability-usage[${abilityKey}].${group}.sprite`);
      }
    }
  }
  for (const entry of Object.values(reverseIndex.species ?? {})) {
    for (const encRef of entry.encounters) {
      addSprite(encRef.variantSprite, `reverse-species-index[${entry.constant}].variantSprite`);
    }
  }

  check(
    queryStringFields.length === 0,
    `Found ${queryStringFields.length} sprite/icon field(s) containing "?" query strings: ${queryStringFields.slice(0, 10).join(', ')}`,
  );

  const resolvedSpritesPrefix = path.resolve(spritesDir) + path.sep;
  const realSpritesPrefix = fs.realpathSync(spritesDir) + path.sep;
  const missingSprites = [];
  const invalidSprites = [];
  for (const rel of referencedSprites) {
    const normalizedRel = rel.replace(/\\/g, '/');
    if (
      !normalizedRel.startsWith('sprites/') ||
      rel.split(/[\\/]/).includes('..') ||
      !/\.png$/i.test(normalizedRel)
    ) {
      invalidSprites.push(`${rel} (must be a safe sprites/*.png path without "..")`);
      continue;
    }
    const diskPath = path.resolve(publicDir, normalizedRel);
    if (!diskPath.startsWith(resolvedSpritesPrefix)) {
      invalidSprites.push(`${rel} (escapes sprites directory)`);
      continue;
    }
    let stat;
    try {
      stat = fs.statSync(diskPath);
    } catch {
      missingSprites.push(rel);
      continue;
    }
    if (!stat.isFile()) {
      missingSprites.push(rel);
      continue;
    }
    let realDiskPath;
    try {
      realDiskPath = fs.realpathSync(diskPath);
    } catch {
      missingSprites.push(rel);
      continue;
    }
    if (!realDiskPath.startsWith(realSpritesPrefix)) {
      invalidSprites.push(`${rel} (symlink escapes sprites directory)`);
    }
  }
  check(
    invalidSprites.length === 0,
    `Invalid ${invalidSprites.length} referenced sprite path(s): ${invalidSprites.slice(0, 10).join(', ')}`,
  );
  check(
    missingSprites.length === 0,
    `Missing ${missingSprites.length} referenced sprite(s): ${missingSprites.slice(0, 10).join(', ')}`,
  );

  // 12. Size report
  const dataStats = dirStats(dataDir);
  const spriteStats = dirStats(spritesDir);
  const mapStats = dirStats(mapsDir);
  const versionFileCount = fs.existsSync(rootVersionPath) ? 1 : 0;
  const versionBytes = versionFileCount === 1 ? fs.statSync(rootVersionPath).size : 0;
  const totalBytes = dataStats.bytes + spriteStats.bytes + mapStats.bytes + versionBytes;

  if (!quiet) {
    console.log('=== Soulgold Atlas Data Verification ===');
    console.log(`Public dir: ${publicDir}`);
    console.log(`Version: ${rootVersion?.latestVersion ?? 'unknown'}`);
    console.log(
      `Grid: ${mapRegions.width}x${mapRegions.height} (${totalGridCells} cells, ${mapRegions.regions.length} MAPSEC + ${mapRegions.offMap.length} OFFMAP)`,
    );
    console.log(
      `Encounters: ${encounters.length} maps (${timeVariantCount} day/night, ${actualDuplicateNames.length} dup display names, ${fishingTableCount} fishing tables, ${speciesNoneCount} SPECIES_NONE, ${floetteVariantsSeen.size} Floette aliases)`,
    );
    console.log(
      `Trainers: ${trainers.length} (${normalCount} Normal, ${hardCount} Hard, ${trainerLocations.size} locations, ${totalPartyMons} party mons, ${aliasedPartyMons} aliased, ${emptyTrainerSprites} empty sprites, ${trainerQuerySprites} with '?')`,
    );
    console.log(
      `Items/Machines: ${Object.keys(locationMap.items.mapped).length} mapped, ${locationMap.items.unmappedGlobal.length} global/unmapped, ${actualWildHeldCount} wild held excluded`,
    );
    console.log(
      `Reverse Index: ${revSpeciesKeys.length} species, ${revEncounterTotal} encounter links, ${revTrainerTotal} trainer links, ${Object.keys(evoGroups).length} evo groups, ${Object.keys(dexGroups).length} dex groups`,
    );
    console.log(
      `Sprites checked: ${referencedSprites.size} unique referenced paths, ${missingSprites.length} missing`,
    );
    console.log('--- Asset Sizes (actual bytes) ---');
    console.log(`  data/    : ${dataStats.files.toLocaleString()} files, ${formatBytes(dataStats.bytes)}`);
    console.log(`  sprites/ : ${spriteStats.files.toLocaleString()} files, ${formatBytes(spriteStats.bytes)}`);
    console.log(`  maps/    : ${mapStats.files.toLocaleString()} files, ${formatBytes(mapStats.bytes)}`);
    console.log(`  version  : ${versionFileCount} file${versionFileCount === 1 ? '' : 's'}, ${formatBytes(versionBytes)}`);
    console.log(
      `  TOTAL    : ${(dataStats.files + spriteStats.files + mapStats.files + versionFileCount).toLocaleString()} files, ${formatBytes(totalBytes)}`,
    );
  }

  if (errors.length > 0) {
    const err = new Error(
      `Verification failed with ${errors.length} violation(s):\n- ${errors.join('\n- ')}`,
    );
    if (!quiet) {
      console.error(`\nFAILED with ${errors.length} violation(s):`);
      for (const e of errors) console.error(`  - ${e}`);
      err.alreadyPrinted = true;
    }
    throw err;
  }

  if (!quiet) {
    console.log('\nPASS: All Phase 0 data integrity invariants verified.');
  }

  return {
    dataStats,
    spriteStats,
    mapStats,
    totalBytes,
    referencedSpriteCount: referencedSprites.size,
    emptyTrainerSprites,
    aliasedPartyMons,
    actualWildHeldCount,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const { publicDir } = parseArgs(process.argv.slice(2));
    verifyPublicDir(publicDir);
  } catch (err) {
    if (!err?.alreadyPrinted) {
      console.error(err instanceof Error ? err.message : String(err));
    }
    process.exit(1);
  }
}
