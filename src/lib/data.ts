/**
 * Cached async data loader and fast lookup indexes over the local Phase 0
 * JSON bundle under `public/data/`.
 */

import { dataUrl, baseUrl } from './assets';
import { slugify } from './format';
import {
  type AbilityData,
  type AbilityUsageEntry,
  type EncounterArea,
  type FrontierData,
  type GuideEntry,
  type GymCapsData,
  type ItemData,
  type LocationMapData,
  type MachineData,
  type MapRegionsData,
  type MoveData,
  type MoveLearnersData,
  type PreEvolutionEntry,
  type RegionDef,
  type OffMapRegionDef,
  type ReverseSpeciesIndexData,
  type SpeciesDetail,
  type SpeciesMeta,
  type SpeciesSummary,
  type TrainerEntry,
  type VersionInfo,
  trainerKey,
} from './types';

export interface AtlasCoreData {
  version: VersionInfo;
  mapRegions: MapRegionsData;
  locationMap: LocationMapData;
  gymCaps: GymCapsData;
  reverseSpecies: ReverseSpeciesIndexData;
  encounters: EncounterArea[];
  trainers: TrainerEntry[];
  species: SpeciesSummary[];
  items: ItemData[];
  machines: MachineData[];
  moves: Record<string, MoveData>;
  abilities: Record<string, AbilityData>;

  // Derived lookup maps for instant cross-linking
  regionById: Map<string, RegionDef | OffMapRegionDef>;
  encounterByMap: Map<string, EncounterArea>;
  trainersByLocation: Map<string, TrainerEntry[]>;
  trainerByKey: Map<string, TrainerEntry>;
  speciesByConstant: Map<string, SpeciesSummary>;
  speciesBySlug: Map<string, SpeciesSummary>;
  speciesByDex: Map<number, SpeciesSummary[]>;
  moveByConstant: Map<string, MoveData>;
  moveBySlug: Map<string, MoveData>;
  moveByNameLower: Map<string, MoveData>;
  abilityByConstant: Map<string, AbilityData>;
  abilityBySlug: Map<string, AbilityData>;
  abilityByNameLower: Map<string, AbilityData>;
  itemByConstant: Map<string, ItemData>;
  itemBySlug: Map<string, ItemData>;
  itemByNameLower: Map<string, ItemData>;
  machineByMove: Map<string, MachineData>;
  machineByItem: Map<string, MachineData>;
  machineBySlug: Map<string, MachineData>;
  itemsByRegionId: Map<string, Array<{ item: ItemData; map: string; source: string }>>;
  machinesByRegionId: Map<string, Array<{ machine: MachineData; map: string; source: string }>>;
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(dataUrl(path));
  if (!res.ok) {
    throw new Error(`Failed to load ${path} (${res.status})`);
  }
  return (await res.json()) as T;
}

let corePromise: Promise<AtlasCoreData> | null = null;
let speciesMetaPromise: Promise<SpeciesMeta> | null = null;
let abilityUsagePromise: Promise<Record<string, AbilityUsageEntry>> | null = null;
let frontierPromise: Promise<FrontierData> | null = null;
let guidesPromise: Promise<GuideEntry[]> | null = null;
let preEvolutionsPromise: Promise<Record<string, PreEvolutionEntry[]>> | null = null;

const speciesDetailCache = new Map<string, Promise<SpeciesDetail>>();
const moveLearnersCache = new Map<string, Promise<MoveLearnersData>>();

export function loadCoreData(): Promise<AtlasCoreData> {
  if (corePromise) return corePromise;

  corePromise = (async () => {
    const [
      versionRes,
      mapRegions,
      locationMap,
      gymCaps,
      reverseSpecies,
      encounters,
      trainers,
      species,
      items,
      machines,
      moves,
      abilities,
    ] = await Promise.all([
      fetch(`${baseUrl()}version.json`).then((r) => (r.ok ? r.json() : { latestVersion: 'v1.2.1' })) as Promise<VersionInfo>,
      fetchJson<MapRegionsData>('map-regions.json'),
      fetchJson<LocationMapData>('location-map.json'),
      fetchJson<GymCapsData>('gym-caps.json'),
      fetchJson<ReverseSpeciesIndexData>('reverse-species-index.json'),
      fetchJson<EncounterArea[]>('encounters.json'),
      fetchJson<TrainerEntry[]>('trainers.json'),
      fetchJson<SpeciesSummary[]>('species.json'),
      fetchJson<ItemData[]>('items.json'),
      fetchJson<MachineData[]>('machines.json'),
      fetchJson<Record<string, MoveData>>('moves.json'),
      fetchJson<Record<string, AbilityData>>('abilities.json'),
    ]);

    const regionById = new Map<string, RegionDef | OffMapRegionDef>();
    for (const r of mapRegions.regions) regionById.set(r.id, r);
    for (const r of mapRegions.offMap) regionById.set(r.id, r);

    const encounterByMap = new Map<string, EncounterArea>();
    for (const enc of encounters) encounterByMap.set(enc.map, enc);

    const trainersByLocation = new Map<string, TrainerEntry[]>();
    const trainerByKey = new Map<string, TrainerEntry>();
    for (const tr of trainers) {
      trainerByKey.set(trainerKey(tr.constant, tr.difficulty), tr);
      for (const loc of tr.locations) {
        const list = trainersByLocation.get(loc);
        if (list) list.push(tr);
        else trainersByLocation.set(loc, [tr]);
      }
    }

    const speciesByConstant = new Map<string, SpeciesSummary>();
    const speciesBySlug = new Map<string, SpeciesSummary>();
    const speciesByDex = new Map<number, SpeciesSummary[]>();
    for (const sp of species) {
      // Upstream stores monotypes as ["TYPE_WATER", "TYPE_WATER"]; deduplicate once here.
      sp.types = Array.from(new Set(sp.types));
      speciesByConstant.set(sp.constant, sp);
      speciesBySlug.set(sp.slug, sp);
      const list = speciesByDex.get(sp.dex);
      if (list) list.push(sp);
      else speciesByDex.set(sp.dex, [sp]);
    }

    const moveByConstant = new Map<string, MoveData>();
    const moveBySlug = new Map<string, MoveData>();
    const moveByNameLower = new Map<string, MoveData>();
    for (const [k, m] of Object.entries(moves)) {
      moveByConstant.set(k, m);
      if (m.slug) moveBySlug.set(m.slug, m);
      if (m.name) moveByNameLower.set(m.name.toLowerCase(), m);
    }

    const abilityByConstant = new Map<string, AbilityData>();
    const abilityBySlug = new Map<string, AbilityData>();
    const abilityByNameLower = new Map<string, AbilityData>();
    for (const [k, ab] of Object.entries(abilities)) {
      abilityByConstant.set(k, ab);
      if (ab.slug) abilityBySlug.set(ab.slug, ab);
      if (ab.name) abilityByNameLower.set(ab.name.toLowerCase(), ab);
    }

    const itemByConstant = new Map<string, ItemData>();
    const itemBySlug = new Map<string, ItemData>();
    const itemByNameLower = new Map<string, ItemData>();
    const itemsByRegionId = new Map<string, Array<{ item: ItemData; map: string; source: string }>>();
    for (const it of items) {
      itemByConstant.set(it.constant, it);
      if (it.slug) itemBySlug.set(it.slug, it);
      if (it.name) itemByNameLower.set(it.name.toLowerCase(), it);
      for (const loc of it.locations ?? []) {
        const mapped = locationMap.items.mapped[loc.map];
        if (!mapped) continue;
        const list = itemsByRegionId.get(mapped.regionId);
        const entry = { item: it, map: loc.map, source: loc.source };
        if (list) list.push(entry);
        else itemsByRegionId.set(mapped.regionId, [entry]);
      }
    }

    const machineByMove = new Map<string, MachineData>();
    const machineByItem = new Map<string, MachineData>();
    const machineBySlug = new Map<string, MachineData>();
    const machinesByRegionId = new Map<string, Array<{ machine: MachineData; map: string; source: string }>>();
    for (const mc of machines) {
      machineByMove.set(mc.move, mc);
      machineByItem.set(mc.item, mc);
      machineBySlug.set(mc.slug, mc);
      for (const loc of mc.locations ?? []) {
        const mapped = locationMap.items.mapped[loc.map];
        if (!mapped) continue;
        const list = machinesByRegionId.get(mapped.regionId);
        const entry = { machine: mc, map: loc.map, source: loc.source };
        if (list) list.push(entry);
        else machinesByRegionId.set(mapped.regionId, [entry]);
      }
    }

    return {
      version: versionRes,
      mapRegions,
      locationMap,
      gymCaps,
      reverseSpecies,
      encounters,
      trainers,
      species,
      items,
      machines,
      moves,
      abilities,
      regionById,
      encounterByMap,
      trainersByLocation,
      trainerByKey,
      speciesByConstant,
      speciesBySlug,
      speciesByDex,
      moveByConstant,
      moveBySlug,
      moveByNameLower,
      abilityByConstant,
      abilityBySlug,
      abilityByNameLower,
      itemByConstant,
      itemBySlug,
      itemByNameLower,
      machineByMove,
      machineByItem,
      machineBySlug,
      itemsByRegionId,
      machinesByRegionId,
    };
  })().catch((err) => {
    corePromise = null;
    throw err;
  });

  return corePromise;
}

export function loadSpeciesDetail(slug: string): Promise<SpeciesDetail> {
  const cached = speciesDetailCache.get(slug);
  if (cached) return cached;
  const p = fetchJson<SpeciesDetail>(`species-details/${slug}.json`).catch((err) => {
    speciesDetailCache.delete(slug);
    throw err;
  });
  speciesDetailCache.set(slug, p);
  return p;
}

export function loadSpeciesMeta(): Promise<SpeciesMeta> {
  if (!speciesMetaPromise) {
    speciesMetaPromise = fetchJson<SpeciesMeta>('species-meta.json').catch((err) => {
      speciesMetaPromise = null;
      throw err;
    });
  }
  return speciesMetaPromise;
}

export function loadAbilityUsage(): Promise<Record<string, AbilityUsageEntry>> {
  if (!abilityUsagePromise) {
    abilityUsagePromise = fetchJson<Record<string, AbilityUsageEntry>>('ability-usage.json').catch((err) => {
      abilityUsagePromise = null;
      throw err;
    });
  }
  return abilityUsagePromise;
}

export function loadMoveLearners(slug: string): Promise<MoveLearnersData> {
  const cached = moveLearnersCache.get(slug);
  if (cached) return cached;
  const p = fetchJson<MoveLearnersData>(`move-learners/${slug}.json`).catch((err) => {
    moveLearnersCache.delete(slug);
    throw err;
  });
  moveLearnersCache.set(slug, p);
  return p;
}

export function loadFrontierData(): Promise<FrontierData> {
  if (!frontierPromise) {
    frontierPromise = fetchJson<FrontierData>('frontier.json').catch((err) => {
      frontierPromise = null;
      throw err;
    });
  }
  return frontierPromise;
}

export function loadGuidesData(): Promise<GuideEntry[]> {
  if (!guidesPromise) {
    guidesPromise = fetchJson<GuideEntry[]>('guides.json').catch((err) => {
      guidesPromise = null;
      throw err;
    });
  }
  return guidesPromise;
}

export function loadPreEvolutions(): Promise<Record<string, PreEvolutionEntry[]>> {
  if (!preEvolutionsPromise) {
    preEvolutionsPromise = fetchJson<Record<string, PreEvolutionEntry[]>>('pre-evolutions.json').catch((err) => {
      preEvolutionsPromise = null;
      throw err;
    });
  }
  return preEvolutionsPromise;
}

/** Resolve any species constant (including aliases in reverseSpecies) to a SpeciesSummary. */
export function resolveSpecies(core: AtlasCoreData, constant: string): SpeciesSummary | null {
  if (!constant || constant === 'SPECIES_NONE') return null;
  const direct = core.speciesByConstant.get(constant);
  if (direct) return direct;
  const alias = core.reverseSpecies.aliases[constant];
  if (alias) return core.speciesByConstant.get(alias) ?? null;
  return null;
}

export function resolveMove(core: AtlasCoreData, nameOrConstant: string): MoveData | null {
  if (!nameOrConstant) return null;
  return (
    core.moveByConstant.get(nameOrConstant) ??
    core.moveByNameLower.get(nameOrConstant.toLowerCase()) ??
    core.moveBySlug.get(slugify(nameOrConstant)) ??
    null
  );
}

export function resolveAbility(core: AtlasCoreData, nameOrConstant: string): AbilityData | null {
  if (!nameOrConstant) return null;
  return (
    core.abilityByConstant.get(nameOrConstant) ??
    core.abilityByNameLower.get(nameOrConstant.toLowerCase()) ??
    core.abilityBySlug.get(slugify(nameOrConstant)) ??
    null
  );
}

export function resolveItem(core: AtlasCoreData, nameOrConstant: string): ItemData | null {
  if (!nameOrConstant) return null;
  return (
    core.itemByConstant.get(nameOrConstant) ??
    core.itemByNameLower.get(nameOrConstant.toLowerCase()) ??
    core.itemBySlug.get(slugify(nameOrConstant)) ??
    null
  );
}

export const UPSTREAM_VERSION_URL = 'https://eemeliri.github.io/soulgold/version.json';

export async function checkUpstreamVersion(): Promise<string> {
  const res = await fetch(UPSTREAM_VERSION_URL, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as VersionInfo;
  return data.latestVersion ?? 'unknown';
}
