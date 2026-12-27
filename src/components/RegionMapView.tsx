import { useMemo, useState } from 'react';
import {
  Award,
  Clock,
  Compass,
  MapPin,
  Moon,
  Search,
  Shield,
  Sparkles,
  Star,
  Sun,
  Swords,
  X,
} from 'lucide-react';
import { mapUrl } from '../lib/assets';
import { type AtlasCoreData, resolveSpecies } from '../lib/data';
import { formatLevelRange, formatMethodLabel } from '../lib/format';
import { computeActiveLevelCap, useNuzlocke } from '../lib/nuzlocke';
import { buildHref, mapHref, pokemonHref } from '../lib/router';
import {
  SPECIAL_ENCOUNTERS,
  SPECIAL_ENCOUNTERS_BY_REGION,
  SPECIAL_ENCOUNTERS_BY_SPECIES,
  type SpecialEncounter,
} from '../lib/special-encounters';
import { useUi } from '../lib/ui-state';
import { type SpeciesSummary, type TrainerEntry, trainerKey } from '../lib/types';
import { PokemonSprite, StatusDot } from './Badges';
import { RouteDrawer } from './RouteDrawer';

const FEATURED_SPECIAL_IDS = [
  'leg-roaming-beasts',
  'leg-ho-oh',
  'leg-lugia',
  'leg-celebi',
  'leg-mew',
  'leg-mewtwo',
  'leg-primal-dialga',
  'leg-darkrai',
  'cafe-chi-yu',
  'leg-paradox',
] as const;

interface NotableBattleItem {
  id: string;
  label: string;
  sublabel: string;
  constant: string;
  regionId: string;
  aceLevel: number;
  hasHardDiff: boolean;
  sprite: string | null;
  defeated: boolean;
  badgeSlot?: number;
  isNext?: boolean;
}

interface RegionHoverData {
  encounterCount: number;
  trainerCount: number;
  defeatedCount: number;
  minLevel: number | null;
  maxLevel: number | null;
  encounters: Array<{
    constant: string;
    name: string;
    sprite: string | null;
    minLevel: number;
    maxLevel: number;
    rate: number;
    method: string;
  }>;
  trainers: TrainerEntry[];
  isGym: boolean;
  hasHardBoss: boolean;
  hasDistinctTimeVariants: boolean;
  allEncounterSpecies: Set<string>;
}

function collectUniqueSpecies(
  methods: Array<{ mons: Array<{ species: string; hasSpecies: boolean }> }>
): Set<string> {
  const set = new Set<string>();
  for (const m of methods) {
    for (const mon of m.mons) {
      if (mon.hasSpecies && mon.species && mon.species !== 'SPECIES_NONE') {
        set.add(mon.species);
      }
    }
  }
  return set;
}

function setsDiffer(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return true;
  for (const item of a) {
    if (!b.has(item)) return true;
  }
  return false;
}

export function RegionMapView({
  core,
  selectedRegionId,
  selectedSubMap,
  selectedTab,
  onSelectRegion,
  onCloseRegion,
}: {
  core: AtlasCoreData;
  selectedRegionId: string | null;
  selectedSubMap?: string | null;
  selectedTab?: 'encounters' | 'trainers' | 'items' | null;
  onSelectRegion: (regionId: string) => void;
  onCloseRegion: () => void;
}) {
  const { difficulty, setDifficulty, timeOfDay, setTimeOfDay } = useUi();
  const { activeRun, getRegionNuzlockeStatus, isDupeSpecies } = useNuzlocke();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [sidebarHoveredId, setSidebarHoveredId] = useState<string | null>(null);
  const [encounterTab, setEncounterTab] = useState<'featured' | 'legendary' | 'mythical' | 'gift'>('featured');
  const [highlightQuery, setHighlightQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesSummary | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);

  const levelCap = useMemo(
    () => computeActiveLevelCap(core.gymCaps, activeRun, difficulty),
    [core.gymCaps, activeRun, difficulty]
  );

  // Build rich per-region preview data reacting immediately to Day/Night & Normal/Hard
  const { regionStats, timeVariantRegionIds, hardRegionIds } = useMemo(() => {
    const map = new Map<string, RegionHoverData>();
    const timeVariantIds: string[] = [];
    const hardIds = new Set<string>();
    const allRegions = [...core.mapRegions.regions, ...core.mapRegions.offMap];

    for (const r of allRegions) {
      const mapping = core.locationMap.regions[r.id];
      const encMaps = mapping?.encounterMaps ?? [];
      const trLocs = mapping?.trainerLocations ?? [];

      const speciesRates = new Map<
        string,
        {
          constant: string;
          name: string;
          sprite: string | null;
          minLevel: number;
          maxLevel: number;
          rate: number;
          method: string;
        }
      >();
      const allEncounterSpecies = new Set<string>();
      let minLevel: number | null = null;
      let maxLevel: number | null = null;
      let hasDistinctTimeVariants = false;

      for (const mapKey of encMaps) {
        const enc = core.encounterByMap.get(mapKey);
        if (!enc) continue;

        const dayVar = enc.variants.find((v) => v.time === 'Day');
        const nightVar = enc.variants.find((v) => v.time === 'Night');
        if (dayVar && nightVar) {
          if (setsDiffer(collectUniqueSpecies(dayVar.methods), collectUniqueSpecies(nightVar.methods))) {
            hasDistinctTimeVariants = true;
          }
        }

        const variant =
          enc.variants.find((v) => v.time === timeOfDay) ??
          dayVar ??
          enc.variants[0];
        if (!variant) continue;

        for (const method of variant.methods) {
          for (const mon of method.mons) {
            if (!mon.hasSpecies || !mon.species || mon.species === 'SPECIES_NONE') continue;
            allEncounterSpecies.add(mon.species);
            if (minLevel == null || mon.minLevel < minLevel) minLevel = mon.minLevel;
            if (maxLevel == null || mon.maxLevel > maxLevel) maxLevel = mon.maxLevel;
            const prev = speciesRates.get(mon.species);
            if (!prev || mon.rate > prev.rate) {
              speciesRates.set(mon.species, {
                constant: mon.species,
                name: mon.name,
                sprite: mon.sprite,
                minLevel: mon.minLevel,
                maxLevel: mon.maxLevel,
                rate: mon.rate,
                method: formatMethodLabel(method.method),
              });
            }
          }
        }
      }

      if (hasDistinctTimeVariants) {
        timeVariantIds.push(r.id);
      }

      const encounters = Array.from(speciesRates.values()).sort((a, b) => b.rate - a.rate);

      // Deduplicate trainers by base constant within each sub-location, picking active difficulty
      const seenTrainerBase = new Set<string>();
      const trainers: TrainerEntry[] = [];
      let defeatedCount = 0;
      let isGym = false;
      let hasHardBoss = false;

      for (const loc of trLocs) {
        if (/Gym$/i.test(loc)) isGym = true;
        const list = core.trainersByLocation.get(loc) ?? [];
        const byConst = new Map<string, typeof list>();
        for (const tr of list) {
          if (tr.difficulty === 'Hard') hasHardBoss = true;
          const bucket = byConst.get(tr.constant);
          if (bucket) bucket.push(tr);
          else byConst.set(tr.constant, [tr]);
        }
        for (const [constant, variants] of byConst.entries()) {
          if (seenTrainerBase.has(`${loc}:${constant}`)) continue;
          seenTrainerBase.add(`${loc}:${constant}`);
          const chosen =
            difficulty === 'Hard'
              ? variants.find((v) => v.difficulty === 'Hard') ?? variants[0]!
              : variants.find((v) => v.difficulty === 'Normal') ?? variants[0]!;
          trainers.push(chosen);
          if (activeRun.defeatedTrainers[trainerKey(chosen.constant, chosen.difficulty)]) {
            defeatedCount++;
          }
        }
      }

      if (hasHardBoss) {
        hardIds.add(r.id);
      }

      map.set(r.id, {
        encounterCount: allEncounterSpecies.size,
        trainerCount: trainers.length,
        defeatedCount,
        minLevel,
        maxLevel,
        encounters,
        trainers,
        isGym,
        hasHardBoss,
        hasDistinctTimeVariants,
        allEncounterSpecies,
      });
    }

    return { regionStats: map, timeVariantRegionIds: timeVariantIds, hardRegionIds: hardIds };
  }, [core, timeOfDay, difficulty, activeRun.defeatedTrainers]);

  // Suggestions for Highlight Pokémon search box
  const speciesSuggestions = useMemo(() => {
    const q = highlightQuery.trim().toLowerCase();
    if (!q || (selectedSpecies && selectedSpecies.name.toLowerCase() === q)) return [];
    const results: SpeciesSummary[] = [];
    for (const sp of core.species) {
      if (sp.name.toLowerCase().includes(q) || String(sp.dex) === q) {
        results.push(sp);
        if (results.length >= 8) break;
      }
    }
    return results;
  }, [core.species, highlightQuery, selectedSpecies]);

  // Matching regions when highlighting a Pokémon (wild + static/special + Day/Night availability)
  const { highlightedRegionIds, speciesTimeInfo, specialMatchCount, hasOffMapMatch } = useMemo(() => {
    const set = new Set<string>();
    const targets: string[] = [];

    if (selectedSpecies) {
      targets.push(selectedSpecies.constant);
    } else if (highlightQuery.trim().length >= 2) {
      const q = highlightQuery.trim().toLowerCase();
      for (const sp of core.species) {
        if (sp.name.toLowerCase().includes(q)) targets.push(sp.constant);
      }
    }

    let seenDay = false;
    let seenNight = false;
    let specialCount = 0;

    for (const c of targets) {
      const rev = core.reverseSpecies.species[c];
      if (rev) {
        for (const enc of rev.encounters) {
          if (enc.time === 'Day') seenDay = true;
          if (enc.time === 'Night') seenNight = true;
          const area = core.encounterByMap.get(enc.map);
          if (!area?.hasTimeVariants || !enc.time || enc.time === timeOfDay) {
            set.add(enc.regionId);
          }
        }
      }
      const specials = SPECIAL_ENCOUNTERS_BY_SPECIES.get(c);
      if (specials) {
        specialCount += specials.length;
        for (const se of specials) {
          set.add(se.regionId);
        }
      }
    }

    const offMapIds = new Set(core.mapRegions.offMap.map((r) => r.id));
    let offMap = false;
    for (const rid of set) {
      if (offMapIds.has(rid)) {
        offMap = true;
        break;
      }
    }

    return {
      highlightedRegionIds: set,
      speciesTimeInfo: { seenDay, seenNight },
      specialMatchCount: specialCount,
      hasOffMapMatch: offMap,
    };
  }, [selectedSpecies, highlightQuery, core, timeOfDay]);

  const offMapIdSet = useMemo(
    () => new Set(core.mapRegions.offMap.map((r) => r.id)),
    [core.mapRegions.offMap]
  );

  // Notable bosses (8 Gyms, Blaine, Lance, Mt. Silver Final Rival) linked to map + active Nuzlocke progress
  const notableBattles = useMemo<NotableBattleItem[]>(() => {
    const locToRegion = new Map<string, string>();
    for (const [rid, info] of Object.entries(core.locationMap.regions)) {
      for (const loc of info.trainerLocations ?? []) {
        if (!locToRegion.has(loc)) locToRegion.set(loc, rid);
      }
    }

    const resolveTr = (constant: string) =>
      core.trainerByKey.get(trainerKey(constant, difficulty)) ??
      core.trainerByKey.get(trainerKey(constant, 'Normal')) ??
      core.trainerByKey.get(trainerKey(constant, 'Hard'));

    const items: NotableBattleItem[] = [];
    const pushBoss = (
      id: string,
      label: string,
      sublabel: string,
      constant: string,
      location: string,
      normalAce: number,
      hardAce: number,
      badgeSlot?: number
    ) => {
      const regionId = locToRegion.get(location);
      if (!regionId) return;
      const tr = resolveTr(constant);
      const hardTr = core.trainerByKey.get(trainerKey(constant, 'Hard'));
      const defeated =
        Boolean(badgeSlot && activeRun.badgesEarned.includes(badgeSlot)) ||
        Boolean(tr && activeRun.defeatedTrainers[trainerKey(tr.constant, tr.difficulty)]);
      items.push({
        id,
        label,
        sublabel,
        constant,
        regionId,
        aceLevel: difficulty === 'Hard' ? hardAce : normalAce,
        hasHardDiff: Boolean(hardTr || hardAce !== normalAce),
        sprite: tr?.sprite ?? null,
        defeated,
        badgeSlot,
      });
    };

    for (const b of core.gymCaps.badges) {
      if (b.kind === 'fixed' && b.constant && b.location) {
        pushBoss(
          `badge-${b.slot}`,
          b.label,
          `Badge ${b.slot}`,
          b.constant,
          b.location,
          b.normalAce,
          b.hardAce,
          b.slot
        );
      } else if (b.slot === 5) {
        const tier = core.gymCaps.scaledPool.tiers[0];
        if (tier) {
          for (const leader of tier.leaders) {
            pushBoss(
              `scaled-${leader.leader.toLowerCase()}`,
              leader.leader,
              'Scaled Gym',
              leader.constant,
              leader.location,
              leader.normalAce,
              leader.hardAce
            );
          }
        }
      }
    }

    const postTargets = new Set([
      'TRAINER_BLAINE_OLIVINE',
      'TRAINER_LANCE_1',
      'TRAINER_RIVAL_GOLD_FINAL',
    ]);
    for (const p of core.gymCaps.postBadge) {
      if (!postTargets.has(p.constant)) continue;
      const label =
        p.constant === 'TRAINER_RIVAL_GOLD_FINAL'
          ? 'Gold / Crystal'
          : p.constant === 'TRAINER_BLAINE_OLIVINE'
            ? 'Blaine'
            : 'Lance';
      const sublabel =
        p.tier === 'post-8th' ? 'Post-8th' : p.tier === 'league' ? 'Champion' : 'Final Rival';
      pushBoss(
        `post-${p.constant}`,
        label,
        sublabel,
        p.constant,
        p.location,
        p.normalAce,
        p.hardAce
      );
    }

    const nextIdx = items.findIndex((x) => !x.defeated);
    if (nextIdx >= 0) items[nextIdx] = { ...items[nextIdx]!, isNext: true };

    return items;
  }, [core, difficulty, activeRun.badgesEarned, activeRun.defeatedTrainers]);

  const previewEncounters = useMemo<SpecialEncounter[]>(() => {
    if (encounterTab === 'featured') {
      const byId = new Map(SPECIAL_ENCOUNTERS.map((e) => [e.id, e]));
      return FEATURED_SPECIAL_IDS.map((id) => byId.get(id)).filter(
        (x): x is SpecialEncounter => Boolean(x)
      );
    }
    if (encounterTab === 'legendary') {
      return SPECIAL_ENCOUNTERS.filter((e) => e.kind === 'legendary');
    }
    if (encounterTab === 'mythical') {
      return SPECIAL_ENCOUNTERS.filter((e) => e.kind === 'mythical');
    }
    return SPECIAL_ENCOUNTERS.filter(
      (e) => e.kind === 'gift' || e.kind === 'trade' || e.kind === 'special'
    );
  }, [encounterTab]);

  const isFiltering = Boolean(selectedSpecies || highlightQuery.trim().length >= 2);
  const selectedIsDupe =
    selectedSpecies ? isDupeSpecies(selectedSpecies.constant, core.reverseSpecies) : false;

  const { image, tileSize, width, height } = core.mapRegions;
  const { crop } = image;
  const viewW = width * tileSize; // 224
  const viewH = height * tileSize; // 120

  const previewRegionId = hoveredId;
  const previewRegion = previewRegionId ? core.regionById.get(previewRegionId) ?? null : null;
  const previewStats = previewRegionId ? regionStats.get(previewRegionId) ?? null : null;
  const previewMapping = previewRegionId ? core.locationMap.regions[previewRegionId] ?? null : null;

  return (
    <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-start">
      {/* LEFT COLUMN: Toolbar + Banners + Clean Map + Off-Map Dock (truncated cleanly away from right sidebar) */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {/* Control Toolbar — Clean, focused controls only */}
        <section className="pokenav-panel flex flex-wrap items-center justify-between gap-2.5 rounded-lg px-3.5 py-2">
        {/* Highlight Pokémon Search */}
        <div className="relative min-w-[210px] flex-1 max-w-sm">
          <div className="flex items-center gap-2 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 focus-within:border-[var(--sg-amber)]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--sg-amber)]" />
            <input
              id="map-highlight-search"
              type="text"
              value={highlightQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
              onChange={(e) => {
                setHighlightQuery(e.target.value);
                if (selectedSpecies) setSelectedSpecies(null);
              }}
              placeholder="Highlight Pokémon on map…"
              className="w-full bg-transparent text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:outline-none"
            />
            {(highlightQuery || selectedSpecies) && (
              <button
                type="button"
                onClick={() => {
                  setHighlightQuery('');
                  setSelectedSpecies(null);
                }}
                className="text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
                aria-label="Clear Pokémon highlight"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchFocused && speciesSuggestions.length > 0 && (
            <div className="pokenav-panel-elevated absolute left-0 right-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-md py-1">
              {speciesSuggestions.map((sp) => {
                const regionIds = new Set<string>(
                  core.reverseSpecies.species[sp.constant]?.encounters.map((e) => e.regionId) ?? []
                );
                const specials = SPECIAL_ENCOUNTERS_BY_SPECIES.get(sp.constant);
                if (specials) {
                  for (const se of specials) regionIds.add(se.regionId);
                }
                const count = regionIds.size;
                return (
                  <button
                    key={sp.constant}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSelectedSpecies(sp);
                      setHighlightQuery(sp.name);
                      setSearchFocused(false);
                    }}
                    className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs hover:bg-[var(--sg-surface-hover)]"
                  >
                    <PokemonSprite src={sp.sprite} alt={sp.name} size={24} />
                    <span className="font-medium text-[var(--sg-text)]">{sp.name}</span>
                    <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">#{sp.dex}</span>
                    <span
                      className={`ml-auto text-[10px] ${
                        count > 0 ? 'text-[var(--sg-teal)]' : 'text-[var(--sg-muted)]'
                      }`}
                    >
                      {count > 0 ? `${count} area${count === 1 ? '' : 's'}` : 'No map spot'}
                      {specials && specials.length > 0 ? ' · Special' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Time, Difficulty & Level Cap */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Day / Night toggle */}
          <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]">
            <button
              type="button"
              onClick={() => setTimeOfDay('Day')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-colors ${
                timeOfDay === 'Day'
                  ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                  : 'text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
              }`}
              title="Day encounters"
            >
              <Sun className="h-3 w-3" /> Day
            </button>
            <button
              type="button"
              onClick={() => setTimeOfDay('Night')}
              className={`inline-flex items-center gap-1 border-l border-[var(--sg-border)] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                timeOfDay === 'Night'
                  ? 'bg-[var(--sg-info-soft)] text-[var(--sg-info)]'
                  : 'text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
              }`}
              title="Night encounters"
            >
              <Moon className="h-3 w-3" /> Night
            </button>
          </div>

          {/* Normal / Hard toggle */}
          <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]">
            <button
              type="button"
              onClick={() => setDifficulty('Normal')}
              className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${
                difficulty === 'Normal'
                  ? 'bg-[var(--sg-teal-soft)] text-[var(--sg-teal)]'
                  : 'text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => setDifficulty('Hard')}
              className={`border-l border-[var(--sg-border)] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                difficulty === 'Hard'
                  ? 'bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                  : 'text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
              }`}
            >
              Hard
            </button>
          </div>

          {/* Active Level Cap badge */}
          <a
            href="#/nuzlocke"
            className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sg-amber-bright)] hover:border-[var(--sg-amber)]"
            title="Active level cap"
          >
            <Shield className="h-3 w-3" />
            <span className="font-mono-data">Cap Lv {levelCap.level}</span>
            <span className="hidden text-[10px] font-normal text-[var(--sg-text-secondary)] sm:inline">
              ({levelCap.label})
            </span>
          </a>
        </div>
      </section>

      {/* Active Hard-mode highlight banner */}
      {!isFiltering && difficulty === 'Hard' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--sg-danger)]/50 bg-[var(--sg-danger-soft)] px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-[var(--sg-text)]">
            <Swords className="h-3.5 w-3.5 shrink-0 text-[var(--sg-danger)]" />
            <span>
              <strong className="text-[var(--sg-danger)]">Hard Mode</strong> ·{' '}
              <strong className="font-mono-data">{hardRegionIds.size}</strong> areas with changed fights
            </span>
          </div>
        </div>
      )}

      {/* Active Pokémon highlight banner */}
      {isFiltering && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {selectedSpecies && <PokemonSprite src={selectedSpecies.sprite} alt={selectedSpecies.name} size={28} />}
            <span className="text-[var(--sg-text)]">
              <strong className="text-[var(--sg-amber-bright)]">
                {selectedSpecies ? selectedSpecies.name : `"${highlightQuery.trim()}"`}
              </strong>{' '}
              {highlightedRegionIds.size > 0 ? (
                <>
                  — <strong className="font-mono-data">{highlightedRegionIds.size}</strong> area
                  {highlightedRegionIds.size === 1 ? '' : 's'}
                  {specialMatchCount > 0 ? ' (incl. special)' : ''}
                </>
              ) : speciesTimeInfo.seenDay || speciesTimeInfo.seenNight ? (
                <>— not spawning during <strong>{timeOfDay}</strong></>
              ) : (
                <>— no wild or static map location (evo / event only)</>
              )}
            </span>
            {highlightedRegionIds.size > 0 && hasOffMapMatch && (
              <span className="rounded bg-[var(--sg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sg-amber-bright)]">
                See off-grid below
              </span>
            )}
            {highlightedRegionIds.size === 0 && (speciesTimeInfo.seenDay || speciesTimeInfo.seenNight) && (
              <span className="rounded bg-[var(--sg-info-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sg-info)]">
                Switch to {speciesTimeInfo.seenNight ? 'Night' : 'Day'}
              </span>
            )}
            {selectedIsDupe && (
              <span className="rounded bg-[var(--sg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sg-amber-bright)]">
                Caught in evo line
              </span>
            )}
          </div>
          {selectedSpecies && (
            <a
              href={`#/pokemon/${selectedSpecies.slug}`}
              className="font-semibold text-[var(--sg-amber-bright)] underline decoration-[var(--sg-amber)]/50 hover:decoration-[var(--sg-amber)]"
            >
              {selectedSpecies.name} Pokédex →
            </a>
          )}
        </div>
      )}

      {/* Clean 28×15 PokéNav Pixel-Art Map */}
      <section className="pokenav-bezel relative min-w-0 overflow-hidden rounded-xl p-1.5 sm:p-2.5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[var(--sg-map-header-muted)]">
          <div className="flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-[var(--sg-amber)]" />
            <span className="font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-map-header-text)]">
              Johto Region
            </span>
            {selectedRegionId && previewRegion && previewRegion.id !== selectedRegionId && (
              <span className="rounded border border-[var(--sg-border)] bg-[var(--sg-map-pill-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sg-map-pill-text)]">
                {previewRegion.name}
                {previewStats?.trainerCount
                  ? ` · ${previewStats.trainerCount} trainer${previewStats.trainerCount === 1 ? '' : 's'}`
                  : ''}
                {previewStats?.encounterCount ? ` · ${previewStats.encounterCount} mons` : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono-data text-[10px] font-semibold ${
                timeOfDay === 'Night'
                  ? 'border-[var(--sg-info)]/40 bg-[var(--sg-info-soft)] text-[var(--sg-info)]'
                  : 'border-[var(--sg-amber)]/40 bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
              }`}
            >
              {timeOfDay === 'Night' ? <Moon className="h-2.5 w-2.5" /> : <Sun className="h-2.5 w-2.5" />}
              {timeOfDay.toUpperCase()}
            </span>
          </div>
        </div>

        <div
          className="map-scanlines relative w-full overflow-x-auto rounded-md border border-[var(--sg-border)] bg-[#0a1b22]"
          onMouseLeave={() => setHoveredId(null)}
        >
            <svg
              viewBox={`0 0 ${viewW} ${viewH}`}
              className="block h-auto w-full min-w-[420px] lg:min-w-0 select-none"
              role="img"
              aria-label="Clean interactive Johto region map"
            >
              <defs>
                <clipPath id="johto-crop-clip">
                  <rect x="0" y="0" width={viewW} height={viewH} />
                </clipPath>
              </defs>

              {/* Authentic in-game region map cropped cleanly to the 28×15 grid */}
              <g clipPath="url(#johto-crop-clip)">
                <image
                  href={mapUrl('fullmap_revealed.png')}
                  x={-crop.x}
                  y={-crop.y}
                  width={image.width}
                  height={image.height}
                  style={{ imageRendering: 'pixelated' }}
                />
              </g>

              {/* Ambient Day/Night tint so toggling Day/Night gives unmistakable feedback */}
              <rect
                x="0"
                y="0"
                width={viewW}
                height={viewH}
                fill={timeOfDay === 'Night' ? '#0b163b' : '#fff3c4'}
                fillOpacity={timeOfDay === 'Night' ? 0.28 : 0.04}
                pointerEvents="none"
                style={{ transition: 'fill-opacity 220ms ease, fill 220ms ease' }}
              />

              {/* Subtle dimming when highlighting matching Pokémon areas or Hard-mode fights */}
              {((isFiltering && highlightedRegionIds.size > 0) || (!isFiltering && difficulty === 'Hard')) && (
                <rect
                  x="0"
                  y="0"
                  width={viewW}
                  height={viewH}
                  fill="#040c10"
                  fillOpacity={isFiltering ? '0.45' : '0.32'}
                  pointerEvents="none"
                />
              )}

              {/* Clean invisible hitboxes — zero labels, zero dots, zero idle clutter */}
              {core.mapRegions.regions.map((region) => {
                const isSelected = selectedRegionId === region.id;
                const isHovered = hoveredId === region.id || sidebarHoveredId === region.id;
                const isMatched = highlightedRegionIds.has(region.id);
                const isHardHighlight = !isFiltering && difficulty === 'Hard' && hardRegionIds.has(region.id);
                const stats = regionStats.get(region.id);
                const showOutline = isSelected || isHovered || isMatched || isHardHighlight;

                return (
                  <g
                    key={region.id}
                    data-region-id={region.id}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setHoveredId(region.id)}
                    onFocus={() => setHoveredId(region.id)}
                    onClick={() => onSelectRegion(region.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${region.name}${stats?.encounterCount ? `, ${stats.encounterCount} wild species` : ''}${stats?.trainerCount ? `, ${stats.trainerCount} trainers` : ''}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRegion(region.id);
                      }
                    }}
                  >
                    {region.cells.map((cell) => (
                      <rect
                        key={`${region.id}-${cell.x}-${cell.y}`}
                        x={cell.x * tileSize}
                        y={cell.y * tileSize}
                        width={tileSize}
                        height={tileSize}
                        rx={showOutline ? 0.8 : 0}
                        fill={
                          isMatched || isSelected
                            ? '#e7b14a'
                            : isHardHighlight
                              ? '#e4746b'
                              : isHovered
                                ? '#49b3ad'
                                : 'transparent'
                        }
                        fillOpacity={
                          isSelected
                            ? 0.72
                            : isMatched
                              ? 0.42
                              : isHardHighlight
                                ? 0.34
                                : isHovered
                                  ? 0.3
                                  : 0
                        }
                        stroke={
                          isSelected
                            ? '#fff3c4'
                            : isMatched
                              ? '#f6d586'
                              : isHardHighlight
                                ? '#ff9d95'
                                : isHovered
                                  ? '#ffffff'
                                  : 'none'
                        }
                        strokeWidth={isSelected ? 1 : showOutline ? 0.7 : 0}
                        className={
                          isSelected
                            ? 'map-selected-blink'
                            : isMatched || isHardHighlight
                              ? 'map-cell-highlight'
                              : undefined
                        }
                      />
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Off-Map Dock Strip: Islands, Caves & Special Areas (inside left column) */}
        <section className="pokenav-panel rounded-lg px-3.5 py-3">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--sg-amber)]" />
              <h2 className="font-pixel text-[11px] uppercase tracking-wider text-[var(--sg-text)]">
                Islands, Caves &amp; Special Areas
              </h2>
              <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                ({core.mapRegions.offMap.length} off-grid)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(145px,1fr))] gap-2">
            {core.mapRegions.offMap.map((area) => {
              const mapping = core.locationMap.regions[area.id];
              const stats = regionStats.get(area.id);
              const isSelected = selectedRegionId === area.id;
              const isMatched = highlightedRegionIds.has(area.id) || sidebarHoveredId === area.id;
              const isHardHighlight = !isFiltering && difficulty === 'Hard' && hardRegionIds.has(area.id);
              const nuzStatus = getRegionNuzlockeStatus(mapping?.encounterMaps ?? []);
              return (
                <button
                  key={area.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(area.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectRegion(area.id)}
                  className={`flex flex-col items-start gap-1 rounded-md border px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'offmap-selected-blink border-[var(--sg-amber-bright)] bg-[var(--sg-amber-soft)]'
                      : isMatched
                        ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]'
                        : isHardHighlight
                          ? 'border-[var(--sg-danger)] bg-[var(--sg-danger-soft)]'
                          : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] hover:border-[var(--sg-border-strong)] hover:bg-[var(--sg-surface-hover)]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-semibold text-[var(--sg-text)]">
                      {area.name}
                    </span>
                    <StatusDot status={nuzStatus} size="xs" />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono-data text-[10px] text-[var(--sg-muted)]">
                    <span>{stats?.encounterCount ?? 0} mons</span>
                    {(stats?.trainerCount ?? 0) > 0 && (
                      <span>· {stats?.trainerCount} tr</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* UNIFIED RIGHT SIDEBAR (Desktop lg+): exact same frame smoothly transitions idle ↔ hover ↔ clicked RouteDrawer */}
      <aside className="pokenav-panel hidden w-full shrink-0 flex-col overflow-hidden rounded-xl lg:sticky lg:top-[98px] lg:flex lg:h-[calc(100vh-114px)] lg:w-[390px] lg:self-start xl:w-[430px]">
        {selectedRegionId ? (
          <RouteDrawer
            core={core}
            regionId={selectedRegionId}
            initialSubMap={selectedSubMap}
            initialTab={selectedTab}
            onClose={onCloseRegion}
            embedded
          />
        ) : previewRegion && previewStats ? (
          <div key={previewRegion.id} className="animate-panel-fade flex h-full flex-col overflow-hidden">
            <header className="border-b border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-3.5 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                    {previewRegion.name}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--sg-muted)]">
                    {previewMapping?.encounterMaps.length ?? 0} area
                    {(previewMapping?.encounterMaps.length ?? 0) === 1 ? '' : 's'}
                    {previewStats.minLevel != null &&
                      ` · ${formatLevelRange(previewStats.minLevel, previewStats.maxLevel)}`}
                  </p>
                </div>
                <StatusDot
                  status={getRegionNuzlockeStatus(previewMapping?.encounterMaps ?? [])}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-teal)]">
                  {previewStats.encounterCount} species ({timeOfDay})
                </span>
                <span className="rounded bg-[var(--sg-amber-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-amber-bright)]">
                  {previewStats.defeatedCount}/{previewStats.trainerCount} trainers
                </span>
                {previewStats.isGym && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-[var(--sg-danger-soft)] px-1.5 py-0.5 font-semibold text-[var(--sg-danger)]">
                    <Award className="h-2.5 w-2.5" /> Gym
                  </span>
                )}
                {previewStats.hasDistinctTimeVariants && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-[var(--sg-info-soft)] px-1.5 py-0.5 font-semibold text-[var(--sg-info)]">
                    <Clock className="h-2.5 w-2.5" /> Day ≠ Night
                  </span>
                )}
                {(SPECIAL_ENCOUNTERS_BY_REGION.get(previewRegion.id)?.length ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-1.5 py-0.5 font-semibold text-[var(--sg-amber-bright)]">
                    <Star className="h-2.5 w-2.5" />
                    {SPECIAL_ENCOUNTERS_BY_REGION.get(previewRegion.id)!.length} Special
                  </span>
                )}
              </div>
            </header>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3.5 py-3 text-xs">
              {/* Special / Static / Gift / Trade preview */}
              {(SPECIAL_ENCOUNTERS_BY_REGION.get(previewRegion.id)?.length ?? 0) > 0 && (
                <div>
                  <h3 className="mb-1.5 flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-amber-bright)]">
                    <Sparkles className="h-3 w-3" /> Static &amp; Special (
                    {SPECIAL_ENCOUNTERS_BY_REGION.get(previewRegion.id)!.length})
                  </h3>
                  <ul className="flex flex-col gap-1.5">
                    {SPECIAL_ENCOUNTERS_BY_REGION.get(previewRegion.id)!.map((se) => {
                      const allConstants = Array.from(
                        new Set([se.speciesConstant, ...(se.relatedSpecies ?? [])])
                      );
                      const sp = resolveSpecies(core, se.speciesConstant);
                      return (
                        <li
                          key={se.id}
                          className="flex flex-col gap-1.5 rounded-md border border-[var(--sg-amber)]/35 bg-[var(--sg-amber-soft)]/50 px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <PokemonSprite src={sp?.sprite} alt={se.label} size={24} />
                            <a
                              href={pokemonHref(se.slug)}
                              className="truncate text-[11px] font-bold text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)] hover:underline"
                            >
                              {se.label}
                            </a>
                            <span className="ml-auto shrink-0 rounded bg-[var(--sg-surface)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--sg-amber-bright)]">
                              {allConstants.length > 1 ? `${allConstants.length} options` : se.kind}
                            </span>
                          </div>
                          {allConstants.length > 1 && (
                            <div className="flex flex-wrap items-center gap-1">
                              {allConstants.slice(0, 10).map((c) => {
                                const opt = resolveSpecies(core, c);
                                if (!opt) return null;
                                return (
                                  <span
                                    key={c}
                                    title={
                                      se.speciesNotes?.[c]
                                        ? `${opt.name} (${se.speciesNotes[c]})`
                                        : opt.name
                                    }
                                    className="inline-flex rounded border border-[var(--sg-border)] bg-[var(--sg-surface)]/80 p-0.5"
                                  >
                                    <PokemonSprite src={opt.sprite} alt={opt.name} size={20} />
                                  </span>
                                );
                              })}
                              {allConstants.length > 10 && (
                                <span className="px-1 font-mono-data text-[9px] text-[var(--sg-muted)]">
                                  +{allConstants.length - 10}
                                </span>
                              )}
                            </div>
                          )}
                          <p className="text-[10px] leading-snug text-[var(--sg-text-secondary)]">
                            {se.condition}{' '}
                            <a
                              href={buildHref('guides', null, {
                                doc: se.guideSlug,
                                section: se.guideSection,
                              })}
                              className="font-semibold text-[var(--sg-teal)] underline"
                            >
                              Guide →
                            </a>
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Trainers preview */}
              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-amber-bright)]">
                  <Swords className="h-3 w-3" /> Trainers ({previewStats.trainerCount})
                </h3>
                {previewStats.trainers.length === 0 ? (
                  <p className="text-[11px] text-[var(--sg-muted)]">No trainers in this area.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {previewStats.trainers.slice(0, 6).map((tr) => {
                      const key = trainerKey(tr.constant, tr.difficulty);
                      const defeated = Boolean(activeRun.defeatedTrainers[key]);
                      return (
                        <li
                          key={key}
                          className="flex flex-col gap-1.5 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <PokemonSprite
                              src={tr.sprite}
                              alt={tr.displayName}
                              size={28}
                              className="rounded border border-[var(--sg-border)] bg-[var(--sg-surface)]"
                            />
                            <div className="min-w-0 flex-1">
                              <div
                                className={`truncate text-xs font-semibold ${
                                  defeated
                                    ? 'line-through text-[var(--sg-muted)]'
                                    : 'text-[var(--sg-text)]'
                                }`}
                              >
                                {tr.displayName}
                              </div>
                              <div className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                                Avg Lv {tr.averageLevel}
                                {tr.difficulty === 'Hard' && (
                                  <span className="ml-1 text-[var(--sg-danger)]">· Hard</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {tr.party.map((mon, i) => (
                              <span
                                key={`${mon.constant}-${i}`}
                                className="inline-flex items-center gap-0.5 rounded bg-[var(--sg-surface)] px-1 py-0.5 font-mono-data text-[9px] text-[var(--sg-text-secondary)]"
                                title={`${mon.displayName} Lv ${mon.level}`}
                              >
                                <PokemonSprite src={mon.sprite} alt={mon.displayName} size={18} />
                                {mon.level}
                              </span>
                            ))}
                          </div>
                        </li>
                      );
                    })}
                    {previewStats.trainers.length > 6 && (
                      <li className="text-center text-[10px] text-[var(--sg-muted)]">
                        +{previewStats.trainers.length - 6} more — click area to view all
                      </li>
                    )}
                  </ul>
                )}
              </div>

              {/* Encounters preview */}
              <div className="border-t border-[var(--sg-border)] pt-2.5">
                <h3 className="mb-1.5 flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-teal)]">
                  <Compass className="h-3 w-3" /> {timeOfDay} Encounters (
                  {previewStats.encounterCount})
                </h3>
                {previewStats.encounters.length === 0 ? (
                  <p className="text-[11px] text-[var(--sg-muted)]">No wild encounters.</p>
                ) : (
                  <ul className="grid grid-cols-1 gap-1">
                    {previewStats.encounters.slice(0, 8).map((mon) => {
                      const resolved = resolveSpecies(core, mon.constant);
                      return (
                        <li
                          key={mon.constant}
                          className="flex items-center gap-2 rounded bg-[var(--sg-bg-subtle)] px-2 py-1"
                        >
                          <PokemonSprite
                            src={mon.sprite ?? resolved?.sprite}
                            alt={mon.name}
                            size={24}
                          />
                          <span className="truncate text-[11px] font-medium text-[var(--sg-text)]">
                            {mon.name}
                          </span>
                          <span className="ml-auto font-mono-data text-[10px] text-[var(--sg-muted)]">
                            {formatLevelRange(mon.minLevel, mon.maxLevel)}
                          </span>
                          <span className="w-8 text-right font-mono-data text-[10px] font-semibold text-[var(--sg-amber-bright)]">
                            {mon.rate}%
                          </span>
                        </li>
                      );
                    })}
                    {previewStats.encounters.length > 8 && (
                      <li className="pt-0.5 text-center text-[10px] text-[var(--sg-muted)]">
                        +{previewStats.encounters.length - 8} more species
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>

            <footer className="border-t border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3.5 py-2 text-center text-[10px] text-[var(--sg-muted)]">
              Click to pin
            </footer>
          </div>
        ) : (
          <div className="animate-panel-fade flex h-full flex-col overflow-hidden text-xs">
            <header className="border-b border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[var(--sg-amber-bright)]">
                  <Compass className="h-4 w-4" />
                  <h2 className="font-pixel text-[11px] uppercase tracking-wider">
                    Area Preview
                  </h2>
                </div>
                <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                  {difficulty} · {timeOfDay}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <a
                  href="#/nuzlocke"
                  className="inline-flex items-center gap-1 rounded bg-[var(--sg-amber-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-amber-bright)] hover:underline"
                >
                  <Award className="h-2.5 w-2.5" /> {activeRun.badgesEarned.length}/8 Badges
                </a>
                <span className="inline-flex items-center gap-1 rounded bg-[var(--sg-danger-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-danger)]">
                  <Swords className="h-2.5 w-2.5" /> {hardRegionIds.size} Hard
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-teal)]">
                  <Sparkles className="h-2.5 w-2.5" /> {SPECIAL_ENCOUNTERS.length} Special
                </span>
              </div>
            </header>

            <div
              className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 py-3"
              onMouseLeave={() => setSidebarHoveredId(null)}
            >
              {/* Boss Battles */}
              <section>
                <h3 className="mb-1.5 flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-amber-bright)]">
                  <Swords className="h-3 w-3" /> Boss Battles
                </h3>
                <ul className="flex flex-col gap-1">
                  {notableBattles.map((boss) => {
                    const reg = core.regionById.get(boss.regionId);
                    return (
                      <li key={boss.id}>
                        <a
                          href={mapHref(boss.regionId, null, 'trainers')}
                          onMouseEnter={() => setSidebarHoveredId(boss.regionId)}
                          onMouseLeave={() => setSidebarHoveredId(null)}
                          onClick={() => setSidebarHoveredId(null)}
                          className={`flex items-center gap-2 rounded-md border px-2 py-1.5 transition-colors ${
                            boss.isNext
                              ? 'border-[var(--sg-amber)]/60 bg-[var(--sg-amber-soft)]/50 hover:border-[var(--sg-amber)]'
                              : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] hover:border-[var(--sg-border-strong)] hover:bg-[var(--sg-surface-hover)]'
                          }`}
                        >
                          <PokemonSprite
                            src={boss.sprite}
                            alt={boss.label}
                            size={24}
                            className="shrink-0 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`truncate text-[11px] font-semibold ${
                                  boss.defeated
                                    ? 'line-through text-[var(--sg-muted)]'
                                    : 'text-[var(--sg-text)]'
                                }`}
                              >
                                {boss.label}
                              </span>
                              {boss.isNext && (
                                <span className="shrink-0 rounded bg-[var(--sg-amber)] px-1 py-0.5 text-[8px] font-bold uppercase text-[#09161b]">
                                  Next
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[10px] text-[var(--sg-muted)]">
                              {boss.sublabel} · {reg?.name ?? boss.regionId}
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-0.5">
                            <span className="font-mono-data text-[10px] font-bold text-[var(--sg-amber-bright)]">
                              Lv {boss.aceLevel}
                            </span>
                            {difficulty === 'Hard' && boss.hasHardDiff && (
                              <span className="rounded bg-[var(--sg-danger-soft)] px-1 text-[8px] font-semibold uppercase text-[var(--sg-danger)]">
                                Hard
                              </span>
                            )}
                          </div>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Notable Encounters (Legendary / Mythical / Gift / Trade) */}
              <section className="border-t border-[var(--sg-border)] pt-3">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-teal)]">
                    <Sparkles className="h-3 w-3" /> Special Encounters
                  </h3>
                  <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                    {previewEncounters.length}
                  </span>
                </div>

                <div className="mb-2 flex gap-1">
                  {(
                    [
                      { id: 'featured', label: 'Featured' },
                      { id: 'legendary', label: 'Legend' },
                      { id: 'mythical', label: 'Mythic' },
                      { id: 'gift', label: 'Gifts' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEncounterTab(tab.id)}
                      className={`flex-1 rounded border px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                        encounterTab === tab.id
                          ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                          : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <ul className="flex flex-col gap-1">
                  {previewEncounters.map((se) => {
                    const sp = resolveSpecies(core, se.speciesConstant);
                    const reg = core.regionById.get(se.regionId);
                    const offGrid = offMapIdSet.has(se.regionId);
                    const optionCount = new Set([se.speciesConstant, ...(se.relatedSpecies ?? [])]).size;
                    return (
                      <li key={se.id}>
                        <a
                          href={mapHref(se.regionId, null, 'encounters')}
                          onMouseEnter={() => setSidebarHoveredId(se.regionId)}
                          onMouseLeave={() => setSidebarHoveredId(null)}
                          onClick={() => setSidebarHoveredId(null)}
                          className="flex items-center gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1.5 transition-colors hover:border-[var(--sg-amber)] hover:bg-[var(--sg-surface-hover)]"
                        >
                          <PokemonSprite src={sp?.sprite} alt={se.label} size={24} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-semibold text-[var(--sg-text)]">
                              {se.label}
                            </div>
                            <div className="truncate text-[10px] text-[var(--sg-muted)]">
                              {reg?.name ?? se.regionId}
                              {optionCount > 1 && ` · ${optionCount} options`}
                              {offGrid && ' · off-grid'}
                            </div>
                          </div>
                          <span className="shrink-0 rounded bg-[var(--sg-surface)] px-1.5 py-0.5 text-[8px] font-semibold uppercase text-[var(--sg-amber-bright)]">
                            {se.kind}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Day ≠ Night Areas */}
              {timeVariantRegionIds.length > 0 && (
                <section className="border-t border-[var(--sg-border)] pt-3">
                  <div className="mb-1.5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase text-[var(--sg-info)]">
                    <Clock className="h-3 w-3" /> Day ≠ Night Areas
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {timeVariantRegionIds.map((rid) => {
                      const reg = core.regionById.get(rid);
                      if (!reg) return null;
                      return (
                        <button
                          key={rid}
                          type="button"
                          onMouseEnter={() => setSidebarHoveredId(rid)}
                          onMouseLeave={() => setSidebarHoveredId(null)}
                          onClick={() => {
                            setSidebarHoveredId(null);
                            onSelectRegion(rid);
                          }}
                          className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--sg-text-secondary)] hover:border-[var(--sg-amber)] hover:text-[var(--sg-amber-bright)]"
                        >
                          {reg.name}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Hard-Mode Boss Areas */}
              {hardRegionIds.size > 0 && (
                <section className="border-t border-[var(--sg-border)] pt-3">
                  <div className="mb-1.5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase text-[var(--sg-danger)]">
                    <Shield className="h-3 w-3" /> Hard-Mode Boss Areas ({hardRegionIds.size})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(hardRegionIds)
                      .map((rid) => core.regionById.get(rid))
                      .filter((r): r is NonNullable<typeof r> => Boolean(r))
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((reg) => (
                        <button
                          key={reg.id}
                          type="button"
                          onMouseEnter={() => setSidebarHoveredId(reg.id)}
                          onMouseLeave={() => setSidebarHoveredId(null)}
                          onClick={() => {
                            setSidebarHoveredId(null);
                            onSelectRegion(reg.id);
                          }}
                          className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--sg-text-secondary)] hover:border-[var(--sg-danger)] hover:text-[var(--sg-danger)]"
                        >
                          {reg.name}
                        </button>
                      ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Mobile bottom sheet fallback when a route is selected below lg breakpoint */}
      {selectedRegionId && (
        <div className="lg:hidden">
          <RouteDrawer
            core={core}
            regionId={selectedRegionId}
            initialSubMap={selectedSubMap}
            initialTab={selectedTab}
            onClose={onCloseRegion}
          />
        </div>
      )}
    </div>
  );
}
