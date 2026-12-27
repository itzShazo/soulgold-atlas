/**
 * Core TypeScript contracts for Soulgold Atlas Phase 0 generated indexes and
 * upstream dataset invariants. Matches PROJECT.md § Interface Contracts.
 */

export type Difficulty = 'Normal' | 'Hard';
export type TimeOfDay = 'Day' | 'Night';
export type FishingRod = 'Old Rod' | 'Good Rod' | 'Super Rod';

export interface VersionInfo {
  latestVersion: string;
}

export function trainerKey(constant: string, difficulty: Difficulty): string {
  return `${constant}:${difficulty}`;
}

export function getFishingRod(slotIndex: number): FishingRod {
  if (slotIndex < 2) return 'Old Rod';
  if (slotIndex < 5) return 'Good Rod';
  return 'Super Rod';
}

/* -------------------------------------------------------------------------- */
/* map-regions.json                                                           */
/* -------------------------------------------------------------------------- */

export interface TileCell {
  x: number;
  y: number;
}

export interface TileBBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RegionDef {
  id: string;
  name: string;
  kind: 'grid';
  cells: TileCell[];
  bbox: TileBBox;
  labelPos: TileCell;
}

export interface OffMapRegionDef {
  id: string;
  name: string;
  kind: 'offmap';
}

export interface MapRegionsImage {
  src: string;
  width: number;
  height: number;
  crop: TileBBox;
  offsetX: number;
  offsetY: number;
}

export interface MapRegionsData {
  width: number;
  height: number;
  tileSize: number;
  image: MapRegionsImage;
  regions: RegionDef[];
  offMap: OffMapRegionDef[];
}

/* -------------------------------------------------------------------------- */
/* location-map.json                                                          */
/* -------------------------------------------------------------------------- */

export interface RegionMappingSummary {
  id: string;
  name: string;
  kind: 'grid' | 'offmap';
  encounterMaps: string[];
  trainerLocations: string[];
  trainerCount: number;
  itemLocationNames: string[];
}

export interface EncounterMapEntry {
  map: string;
  displayName: string;
  regionId: string;
  subAreaLabel: string;
  hasTimeVariants: boolean;
  notes?: string;
}

export interface TrainerLocationEntry {
  location: string;
  regionId: string;
  subAreaLabel: string;
  trainerCount: number;
}

export interface ItemLocationMapping {
  displayName: string;
  regionId: string;
  subAreaLabel?: string;
  notes?: string;
}

export interface DuplicateLocationGroup {
  displayName: string;
  maps: string[];
}

export interface LocationMapData {
  regions: Record<string, RegionMappingSummary>;
  encounters: Record<string, EncounterMapEntry>;
  trainers: Record<string, TrainerLocationEntry>;
  items: {
    mapped: Record<string, ItemLocationMapping>;
    excludedWildHeldCount: number;
    unmappedGlobal: string[];
    unmappedGlobalNotes?: Record<string, string>;
  };
  offMapIds: string[];
  duplicates: DuplicateLocationGroup[];
}

/* -------------------------------------------------------------------------- */
/* gym-caps.json                                                              */
/* -------------------------------------------------------------------------- */

export interface BadgeCapEntry {
  slot: number;
  kind: 'fixed' | 'scaled';
  label: string;
  constant?: string;
  location?: string;
  normalAce: number;
  hardAce: number;
  badgesOwned?: number;
  suffix?: string;
  faqSoftCap?: number | null;
}

export interface ScaledLeaderEntry {
  leader: string;
  constant: string;
  location: string;
  normalAce: number;
  hardAce: number;
}

export interface ScaledTierEntry {
  slot: number;
  badgesOwned: number;
  suffix: string;
  normalMax: number;
  hardMax: number;
  leaders: ScaledLeaderEntry[];
}

export interface ProgressionCapEntry {
  order: number;
  tier: 'post-8th' | 'league' | 'postgame';
  label: string;
  constant: string;
  location: string;
  normalAce: number;
  hardAce: number;
  notes?: string;
}

export interface GymCapsData {
  sourceVersion: string;
  softCapsFromFaq: number[];
  badges: BadgeCapEntry[];
  postBadge: ProgressionCapEntry[];
  scaledPool: {
    constants: string[];
    tiers: ScaledTierEntry[];
  };
}

/* -------------------------------------------------------------------------- */
/* reverse-species-index.json                                                 */
/* -------------------------------------------------------------------------- */

export interface SkippedEncounterSlot {
  map: string;
  time: string;
  method: string;
  species: string;
}

export interface ReverseEncounterRef {
  map: string;
  regionId: string;
  time: string;
  method: string;
  rod?: FishingRod;
  minLevel: number;
  maxLevel: number;
  rate: number;
  variantSpecies?: string;
  variantSprite?: string;
}

export interface ReverseTrainerRef {
  key: string;
  constant: string;
  difficulty: Difficulty;
  location: string;
  regionId: string;
  level: number;
  partyIndex: number;
}

export interface SpeciesReverseEntry {
  constant: string;
  slug: string;
  dex: number;
  evoGroupId: string;
  dexGroupId: string;
  encounters: ReverseEncounterRef[];
  trainers: ReverseTrainerRef[];
}

export interface ReverseSpeciesIndexData {
  version: string;
  dupesGroups: {
    evoGroups: Record<string, string[]>;
    dexGroups: Record<string, string[]>;
  };
  aliases: Record<string, string>;
  skippedEncounterSlots: SkippedEncounterSlot[];
  species: Record<string, SpeciesReverseEntry>;
}

/* -------------------------------------------------------------------------- */
/* Core upstream record types                                                 */
/* -------------------------------------------------------------------------- */

export interface SpeciesStats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface SpeciesSummary {
  id: number;
  constant: string;
  dex: number;
  name: string;
  types: string[];
  stats: SpeciesStats;
  categories: string[];
  bst: number;
  abilities: string[];
  regularAbilities: string[];
  hiddenAbilities: string[];
  innates: string[];
  formLabel?: string;
  sprite: string;
  slug: string;
}

export interface EncounterMon {
  species: string;
  hasSpecies: boolean;
  name: string;
  sprite: string | null;
  minLevel: number;
  maxLevel: number;
  rate: number;
}

export interface EncounterMethod {
  key: string;
  method: string;
  mons: EncounterMon[];
}

export interface EncounterVariant {
  time: TimeOfDay | string;
  baseLabel: string;
  showTime: boolean;
  methods: EncounterMethod[];
}

export interface EncounterArea {
  map: string;
  name: string;
  baseLabel: string;
  hasTimeVariants: boolean;
  variants: EncounterVariant[];
}

export interface TrainerPartyMon {
  name: string;
  displayName: string;
  constant: string;
  level: number;
  ability: string;
  innates: string[];
  nature: string;
  item: string;
  itemConstant: string;
  itemName: string;
  itemDescription: string;
  itemIcon: string | null;
  evs: Partial<SpeciesStats>;
  ivs: Partial<SpeciesStats>;
  moves: string[];
  sprite: string;
}

export interface TrainerEntry {
  constant: string;
  name: string;
  displayName: string;
  difficulty: Difficulty;
  averageLevel: number;
  pic: string;
  sprite: string | null;
  locations: string[];
  party: TrainerPartyMon[];
}

/* -------------------------------------------------------------------------- */
/* Moves, abilities, items, machines, species-details, frontier, guides       */
/* -------------------------------------------------------------------------- */

export interface MoveData {
  id: number;
  constant: string;
  name: string;
  power: number;
  accuracy: number;
  pp: number;
  priority: number;
  type: string;
  category: string;
  description: string;
  abilityBoosts?: Array<{ ability: string; percent: number }>;
  slug: string;
}

export interface AbilityUsageCounts {
  base: number;
  innate: number;
}

export interface AbilityData {
  constant: string;
  name: string;
  description: string;
  slug: string;
  usageCounts?: AbilityUsageCounts;
}

export interface AbilityUsageSpeciesRef {
  species: string;
  name: string;
  dex: number;
  sprite: string | null;
}

export interface AbilityUsageEntry {
  base: AbilityUsageSpeciesRef[];
  innate: AbilityUsageSpeciesRef[];
}

export interface LocationSourceRef {
  map: string;
  source: string;
}

export interface PreEvolutionEntry {
  fromSlug: string;
  fromConstant: string;
  fromName: string;
  method: string;
  label: string;
  itemName?: string;
  conditions?: string[];
  isSpecial: boolean;
}

export interface ItemData {
  id: number;
  constant: string;
  name: string;
  description: string;
  pocket: string;
  sortType?: string;
  itemIcon: string | null;
  itemIcons?: string[];
  locations: LocationSourceRef[];
  location: string;
  slug: string;
}

export interface MachineData {
  kind: 'TM' | 'HM' | string;
  number: number;
  item: string;
  move: string;
  label: string;
  name: string;
  description: string;
  moveName: string;
  type: string;
  category: string;
  power: number;
  accuracy: number;
  pp: number;
  locations: LocationSourceRef[];
  location: string;
  slug: string;
  moveSlug: string;
}

export interface SpeciesEvolution {
  method: string;
  param: string;
  target: string;
  conditions?: unknown[];
  label: string;
  itemName?: string;
}

export interface SpeciesLevelUpMove {
  level: number;
  move: string;
}

export interface SpeciesLocationEntry {
  map: string;
  name: string;
  time: string;
  method: string;
  minLevel: number | null;
  maxLevel: number | null;
  rate: number | null;
}

export interface SpeciesHeldItem {
  slot?: string;
  item?: string;
  itemName?: string;
  name?: string;
  chance?: number;
  rate?: number;
}

export interface SpeciesAcquisitionPath {
  label?: string;
  method?: string;
  location?: string;
  map?: string;
  details?: string;
  description?: string;
}

export interface SpeciesDetail {
  evYield: Partial<SpeciesStats>;
  eggGroups: string[];
  heldItems: Array<string | SpeciesHeldItem>;
  evolutions: SpeciesEvolution[];
  levelUp: SpeciesLevelUpMove[];
  tmhm: string[];
  eggMoves: string[];
  tutors: string[];
  locations: SpeciesLocationEntry[];
  acquisitionPaths: Array<string | SpeciesAcquisitionPath>;
  shinySprite: string | null;
}

export interface SpeciesMeta {
  dedicatedTutors: Record<string, string>;
  megaEvolutions: Record<string, unknown>;
  speciesEvolutions: Record<string, SpeciesEvolution[]>;
}

export interface MoveLearnersData {
  levelUp?: string[];
  tmhm?: string[];
  eggMoves?: string[];
  tutors?: string[];
}

export type FrontierSetTuple = [
  setId: string,
  speciesConstant: string,
  itemConstant: string,
  abilityConstant: string,
  nature: string,
  moves: string[],
  evs: number[],
  ivs: number[],
];

export interface FrontierItemInfo {
  name: string;
  description: string;
  icon: string | null;
}

export interface FrontierSpeciesInfo {
  name: string;
  sprite: string | null;
  link: string;
  baseSpeed: number;
}

export interface FrontierData {
  items: Record<string, FrontierItemInfo>;
  species: Record<string, FrontierSpeciesInfo>;
  sets: FrontierSetTuple[];
  source?: { files?: string[] };
}

export interface GuideEntry {
  slug: string;
  title: string;
  category: string;
  order: number;
  source?: string;
  summary?: string;
  content: string;
}

