import React, { useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
  X,
} from 'lucide-react';
import { mapUrl } from '../lib/assets';
import { type AtlasCoreData, resolveSpecies } from '../lib/data';
import { formatLevelRange } from '../lib/format';
import { computeActiveLevelCap, useNuzlocke } from '../lib/nuzlocke';
import { useUi } from '../lib/ui-state';
import { type RegionDef, type SpeciesSummary, type TileCell, trainerKey } from '../lib/types';
import { PokemonSprite, StatusDot } from './Badges';

interface RegionStats {
  encounterCount: number;
  trainerCount: number;
  defeatedCount: number;
  minLevel: number | null;
  maxLevel: number | null;
  topSprites: Array<{ constant: string; name: string; sprite: string | null }>;
  isGym: boolean;
  hasHardBoss: boolean;
  allEncounterSpecies: Set<string>;
}

/** Snap centroid labels onto an actual member cell (fixes MAPSEC_DARK_CAVE gap at 16,5). */
function getSnappedLabelPos(region: RegionDef): { x: number; y: number } {
  const cx = region.labelPos.x;
  const cy = region.labelPos.y;
  const inCell = region.cells.some(
    (c) => cx >= c.x && cx <= c.x + 1 && cy >= c.y && cy <= c.y + 1
  );
  if (inCell) return { x: cx, y: cy };
  let best: TileCell = region.cells[0] ?? { x: 0, y: 0 };
  let bestDist = Infinity;
  for (const c of region.cells) {
    const dx = c.x + 0.5 - cx;
    const dy = c.y + 0.5 - cy;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return { x: best.x + 0.5, y: best.y + 0.5 };
}

const SHORT_LABELS: Record<string, string> = {
  MAPSEC_SPEAR_PILLAR: 'Spear P.',
  MAPSEC_SNOWTOP_MOUNTAIN: 'Snowtop',
  MAPSEC_VAJRA_PYRAMID: 'Pyramid',
  MAPSEC_VAJRA_DESERT_WEST: 'Vajra W.',
  MAPSEC_VAJRA_DESERT_EAST: 'Vajra E.',
  MAPSEC_RINTO_VILLAGE: 'Rinto',
  MAPSEC_LAKE_OF_RAGE: 'Rage Lake',
  MAPSEC_MT_MORTAR: 'Mortar',
  MAPSEC_ICE_PATH: 'Ice Path',
  MAPSEC_KITAKAMI_MOUNTAIN: 'K. Mtn',
  MAPSEC_KITAKAMI_BORDER: 'Border',
  MAPSEC_KITAKAMI_VILLAGE: 'Kitakami',
  MAPSEC_BATTLE_TOWER: 'B. Tower',
  MAPSEC_BATTLE_FACTORY: 'Factory',
  MAPSEC_INDIGO_PLATEAU: 'Indigo',
  MAPSEC_OLIVINE_LIGHTHOUSE: 'L.House',
  MAPSEC_NATIONAL_PARK: 'Nat. Park',
  MAPSEC_DARK_CAVE: 'Dark C.',
  MAPSEC_GOLDENROD_SHORE: 'G. Shore',
  MAPSEC_RUINS_OF_ALPH: 'Alph',
  MAPSEC_MT_SILVER: 'Mt. Silver',
  MAPSEC_VICTORY_ROAD: 'V. Road',
  MAPSEC_SAFARI_ZONE: 'Safari',
  MAPSEC_SAFARI_ZONE_GATE: 'Gate',
  MAPSEC_RAILWAY_CAVE: 'Railway',
  MAPSEC_DREAM_GARDEN: 'Dream G.',
  MAPSEC_TOHJO_PASS: 'Tohjo P.',
  MAPSEC_TOHJO_FALLS: 'Tohjo F.',
  MAPSEC_WHIRL_ISLANDS: 'Whirl',
  MAPSEC_EMBEDDED_TOWER: 'Embed T.',
  MAPSEC_SLOWPOKE_WELL: 'Well',
  MAPSEC_UNION_CAVE: 'Union',
  MAPSEC_ILEX_FOREST: 'Ilex',
  MAPSEC_SOUTH_SEA: 'S. Sea',
  MAPSEC_NEW_BARK_TOWN: 'New Bark',
  MAPSEC_CHERRYGROVE_CITY: 'Cherryg.',
};

function shortMapLabel(region: RegionDef): string {
  const custom = SHORT_LABELS[region.id];
  if (custom) return custom;
  const m = region.name.match(/^Route\s*(\d+)$/i);
  if (m) return m[1]!;
  if (region.name.endsWith(' City')) return region.name.replace(' City', '');
  if (region.name.endsWith(' Town')) return region.name.replace(' Town', '');
  if (region.name.length > 9) return region.name.slice(0, 8) + '…';
  return region.name;
}

function getLabelAnchor(x: number, width: number): 'start' | 'middle' | 'end' {
  if (x <= 1.2) return 'start';
  if (x >= width - 1.2) return 'end';
  return 'middle';
}

function getLabelX(x: number, tileSize: number, width: number): number {
  if (x <= 1.2) return Math.max(0.8, (x - 0.35) * tileSize);
  if (x >= width - 1.2) return Math.min(width * tileSize - 0.8, (x + 0.35) * tileSize);
  return x * tileSize;
}

function statusStrokeColor(status: 'pending' | 'caught' | 'missed' | 'skipped' | 'mixed' | 'empty'): string {
  if (status === 'caught') return '#58c28d';
  if (status === 'missed') return '#e4746b';
  if (status === 'skipped') return '#84a7af';
  if (status === 'mixed') return '#e7b14a';
  return '#74c2c0';
}

export function RegionMapView({
  core,
  selectedRegionId,
  onSelectRegion,
}: {
  core: AtlasCoreData;
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string) => void;
}) {
  const { difficulty, setDifficulty, timeOfDay, setTimeOfDay } = useUi();
  const { activeRun, getRegionNuzlockeStatus, isDupeSpecies } = useNuzlocke();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showSprites, setShowSprites] = useState(false);
  const [showTrainers, setShowTrainers] = useState(true);
  const [highlightQuery, setHighlightQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesSummary | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);

  const levelCap = useMemo(
    () => computeActiveLevelCap(core.gymCaps, activeRun, difficulty),
    [core.gymCaps, activeRun, difficulty]
  );

  // Compute per-region summary stats for tooltips, badges, and highlighting
  const regionStats = useMemo(() => {
    const map = new Map<string, RegionStats>();
    const allRegions = [...core.mapRegions.regions, ...core.mapRegions.offMap];

    for (const r of allRegions) {
      const mapping = core.locationMap.regions[r.id];
      const encMaps = mapping?.encounterMaps ?? [];
      const trLocs = mapping?.trainerLocations ?? [];

      const speciesRates = new Map<string, { constant: string; name: string; sprite: string | null; maxRate: number }>();
      const allEncounterSpecies = new Set<string>();
      let minLevel: number | null = null;
      let maxLevel: number | null = null;

      for (const mapKey of encMaps) {
        const enc = core.encounterByMap.get(mapKey);
        if (!enc) continue;
        const variant =
          enc.variants.find((v) => v.time === timeOfDay) ??
          enc.variants.find((v) => v.time === 'Day') ??
          enc.variants[0];
        if (!variant) continue;
        for (const method of variant.methods) {
          for (const mon of method.mons) {
            if (!mon.hasSpecies || !mon.species || mon.species === 'SPECIES_NONE') continue;
            allEncounterSpecies.add(mon.species);
            if (minLevel == null || mon.minLevel < minLevel) minLevel = mon.minLevel;
            if (maxLevel == null || mon.maxLevel > maxLevel) maxLevel = mon.maxLevel;
            const prev = speciesRates.get(mon.species);
            if (!prev || mon.rate > prev.maxRate) {
              speciesRates.set(mon.species, {
                constant: mon.species,
                name: mon.name,
                sprite: mon.sprite,
                maxRate: mon.rate,
              });
            }
          }
        }
      }

      const topSprites = Array.from(speciesRates.values())
        .sort((a, b) => b.maxRate - a.maxRate)
        .slice(0, 4)
        .map(({ constant, name, sprite }) => ({ constant, name, sprite }));

      // Filter trainers by active difficulty, falling back to Normal per base constant
      const seenTrainerBase = new Set<string>();
      let trainerCount = 0;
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
          trainerCount++;
          if (activeRun.defeatedTrainers[trainerKey(chosen.constant, chosen.difficulty)]) {
            defeatedCount++;
          }
        }
      }

      map.set(r.id, {
        encounterCount: allEncounterSpecies.size,
        trainerCount,
        defeatedCount,
        minLevel,
        maxLevel,
        topSprites,
        isGym,
        hasHardBoss,
        allEncounterSpecies,
      });
    }

    return map;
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

  // Matching regions when highlighting a Pokémon
  const highlightedRegionIds = useMemo(() => {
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

    if (targets.length === 0) return set;

    for (const c of targets) {
      const rev = core.reverseSpecies.species[c];
      if (!rev) continue;
      for (const enc of rev.encounters) {
        if (!enc.time || enc.time === timeOfDay || !core.encounterByMap.get(enc.map)?.hasTimeVariants) {
          set.add(enc.regionId);
        } else {
          // Still mark region if the user searches globally and it's only available at the other time
          set.add(enc.regionId);
        }
      }
    }
    return set;
  }, [selectedSpecies, highlightQuery, core, timeOfDay]);

  const isFiltering = Boolean(selectedSpecies || highlightQuery.trim().length >= 2);
  const selectedIsDupe =
    selectedSpecies ? isDupeSpecies(selectedSpecies.constant, core.reverseSpecies) : false;

  const { image, tileSize, width, height } = core.mapRegions;
  const { crop } = image;
  const viewW = width * tileSize; // 224
  const viewH = height * tileSize; // 120

  const hoveredRegion = hoveredId ? core.regionById.get(hoveredId) ?? null : null;
  const hoveredStats = hoveredId ? regionStats.get(hoveredId) ?? null : null;
  const hoveredMapping = hoveredId ? core.locationMap.regions[hoveredId] ?? null : null;

  const handlePointerMove = (e: React.MouseEvent<SVGElement>) => {
    const rect = mapContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointer({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Control Toolbar */}
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg px-3.5 py-2.5">
        {/* Highlight Pokémon Search */}
        <div className="relative min-w-[230px] flex-1 max-w-sm">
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
                const count = new Set(core.reverseSpecies.species[sp.constant]?.encounters.map((e) => e.regionId) ?? []).size;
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
                    <span className="ml-auto text-[10px] text-[var(--sg-teal)]">
                      {count} area{count === 1 ? '' : 's'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Map filter pills */}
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
              title="Show Day encounter tables"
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
              title="Show Night encounter tables"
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

          {/* Layer toggles */}
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`pokenav-btn inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
              showLabels ? 'pokenav-btn-active' : ''
            }`}
            title="Toggle route and town labels"
          >
            {showLabels ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Labels
          </button>
          <button
            type="button"
            onClick={() => setShowSprites((v) => !v)}
            className={`pokenav-btn inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
              showSprites ? 'pokenav-btn-active' : ''
            }`}
            title="Toggle mini top-encounter Pokémon sprites on map tiles"
          >
            <Sparkles className="h-3 w-3" />
            Sprites
          </button>
          <button
            type="button"
            onClick={() => setShowTrainers((v) => !v)}
            className={`pokenav-btn inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
              showTrainers ? 'pokenav-btn-active' : ''
            }`}
            title="Toggle trainer and Gym badge indicators"
          >
            <Swords className="h-3 w-3" />
            Trainers
          </button>

          {/* Active Level Cap badge */}
          <a
            href="#/nuzlocke"
            className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sg-amber-bright)] hover:border-[var(--sg-amber)]"
            title="Next undefeated Gym / progression level cap — click to manage badges"
          >
            <Shield className="h-3 w-3" />
            <span className="font-mono-data">Cap Lv {levelCap.level}</span>
            <span className="hidden text-[10px] font-normal text-[var(--sg-text-secondary)] sm:inline">
              ({levelCap.label})
            </span>
          </a>
        </div>
      </section>

      {/* Active Pokémon highlight banner */}
      {isFiltering && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            {selectedSpecies && <PokemonSprite src={selectedSpecies.sprite} alt={selectedSpecies.name} size={28} />}
            <span className="text-[var(--sg-text)]">
              Highlighting{' '}
              <strong className="text-[var(--sg-amber-bright)]">
                {selectedSpecies ? selectedSpecies.name : `"${highlightQuery.trim()}"`}
              </strong>{' '}
              — found in <strong className="font-mono-data">{highlightedRegionIds.size}</strong> region
              {highlightedRegionIds.size === 1 ? '' : 's'}
            </span>
            {selectedIsDupe && (
              <span className="rounded bg-[var(--sg-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sg-amber-bright)]">
                Already caught in evo line (Dupes Clause)
              </span>
            )}
          </div>
          {selectedSpecies && (
            <a
              href={`#/pokemon/${selectedSpecies.slug}`}
              className="font-semibold text-[var(--sg-amber-bright)] underline decoration-[var(--sg-amber)]/50 hover:decoration-[var(--sg-amber)]"
            >
              Open {selectedSpecies.name} Pokédex page →
            </a>
          )}
        </div>
      )}

      {/* Main 28×15 PokéNav Pixel-Art Map */}
      <section className="pokenav-bezel relative overflow-hidden rounded-xl p-1.5 sm:p-2.5">
        <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] text-[var(--sg-muted)]">
          <div className="flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-[var(--sg-amber)]" />
            <span className="font-pixel text-[10px] uppercase tracking-wider text-[#f6d586]">
              Johto Region · PokéNav Atlas
            </span>
            <span className="hidden text-[#9ec0c4] sm:inline">
              (28 × 15 grid · Click any area to inspect encounters, trainers &amp; items)
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-[#9ec0c4]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#58c28d]" /> Caught
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#e4746b]" /> Missed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#e7b14a]" /> Mixed
            </span>
          </div>
        </div>

        <div
          ref={mapContainerRef}
          className="map-scanlines relative w-full overflow-x-auto rounded-md bg-[#0a1b22]"
          onMouseLeave={() => {
            setHoveredId(null);
            setPointer(null);
          }}
        >
          <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            className="block h-auto w-full min-w-[680px] select-none"
            onMouseMove={handlePointerMove}
            role="img"
            aria-label="Interactive Johto region map"
          >
            <defs>
              <clipPath id="johto-crop-clip">
                <rect x="0" y="0" width={viewW} height={viewH} />
              </clipPath>
            </defs>

            {/* Authentic in-game region map cropped directly to the 28×15 grid */}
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

            {/* Subtle dimming when filtering by Pokémon so matched routes pop */}
            {isFiltering && (
              <rect
                x="0"
                y="0"
                width={viewW}
                height={viewH}
                fill="#040c10"
                fillOpacity="0.48"
                pointerEvents="none"
              />
            )}

            {/* Clickable region tile overlays */}
            {core.mapRegions.regions.map((region) => {
              const isSelected = selectedRegionId === region.id;
              const isHovered = hoveredId === region.id;
              const isMatched = highlightedRegionIds.has(region.id);
              const mapping = core.locationMap.regions[region.id];
              const encMaps = mapping?.encounterMaps ?? [];
              const nuzStatus = getRegionNuzlockeStatus(encMaps);
              const stats = regionStats.get(region.id);
              const labelPt = getSnappedLabelPos(region);
              const strokeColor =
                isMatched || isSelected
                  ? '#f6d586'
                  : isHovered
                    ? '#ffffff'
                    : statusStrokeColor(nuzStatus);

              const fillColor = isMatched
                ? '#e7b14a'
                : isSelected
                  ? '#e7b14a'
                  : isHovered
                    ? '#49b3ad'
                    : nuzStatus === 'caught'
                      ? '#58c28d'
                      : nuzStatus === 'missed'
                        ? '#e4746b'
                        : '#0d2229';

              const fillOpacity = isMatched
                ? 0.42
                : isSelected
                  ? 0.34
                  : isHovered
                    ? 0.32
                    : nuzStatus === 'caught' || nuzStatus === 'missed'
                      ? 0.24
                      : 0.08;

              return (
                <g
                  key={region.id}
                  data-region-id={region.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(region.id)}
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
                      x={cell.x * tileSize + 0.25}
                      y={cell.y * tileSize + 0.25}
                      width={tileSize - 0.5}
                      height={tileSize - 0.5}
                      rx={1}
                      fill={fillColor}
                      fillOpacity={fillOpacity}
                      stroke={strokeColor}
                      strokeWidth={isSelected || isMatched || isHovered ? 0.75 : 0.35}
                      strokeOpacity={isSelected || isMatched || isHovered ? 0.95 : 0.55}
                      className={isMatched ? 'map-cell-highlight' : undefined}
                    />
                  ))}

                  {/* Optional mini encounter sprite pinned directly on the region */}
                  {showSprites && stats?.topSprites[0]?.sprite && (
                    <image
                      href={`${import.meta.env.BASE_URL}${stats.topSprites[0].sprite.split('?')[0]}`}
                      x={labelPt.x * tileSize - 5}
                      y={labelPt.y * tileSize - 6}
                      width={10}
                      height={10}
                      pointerEvents="none"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}

                  {/* Gym / Trainer marker */}
                  {showTrainers && stats && (stats.isGym || stats.trainerCount > 0) && (
                    <g pointerEvents="none">
                      {stats.isGym ? (
                        <circle
                          cx={labelPt.x * tileSize + 2.6}
                          cy={labelPt.y * tileSize - 2.6}
                          r={1.7}
                          fill="#e7b14a"
                          stroke="#0b181d"
                          strokeWidth={0.5}
                        />
                      ) : (
                        <circle
                          cx={labelPt.x * tileSize + 2.6}
                          cy={labelPt.y * tileSize - 2.6}
                          r={1.25}
                          fill={stats.defeatedCount === stats.trainerCount ? '#58c28d' : '#49b3ad'}
                          stroke="#0b181d"
                          strokeWidth={0.45}
                        />
                      )}
                    </g>
                  )}

                  {/* Nuzlocke status dot */}
                  {(nuzStatus === 'caught' || nuzStatus === 'missed' || nuzStatus === 'skipped' || nuzStatus === 'mixed') && (
                    <circle
                      cx={labelPt.x * tileSize - 2.6}
                      cy={labelPt.y * tileSize - 2.6}
                      r={1.35}
                      fill={statusStrokeColor(nuzStatus)}
                      stroke="#0b181d"
                      strokeWidth={0.45}
                      pointerEvents="none"
                    />
                  )}

                  {/* Subtle route/town label */}
                  {showLabels && (
                    <text
                      x={getLabelX(labelPt.x, tileSize, width)}
                      y={labelPt.y * tileSize + (showSprites ? 4.2 : 0.9)}
                      textAnchor={getLabelAnchor(labelPt.x, width)}
                      fontSize={/^Route\s*\d+$/i.test(region.name) ? 3.0 : 1.75}
                      fontWeight={700}
                      fill={isMatched || isSelected ? '#fff2c2' : '#f4faf8'}
                      stroke="#061217"
                      strokeWidth={0.7}
                      paintOrder="stroke"
                      pointerEvents="none"
                      style={{ fontFamily: '"IBM Plex Sans", sans-serif' }}
                    >
                      {shortMapLabel(region)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Dynamic Hover Tooltip */}
          {hoveredRegion && hoveredStats && pointer && (
            <div
              className="pokenav-panel-elevated pointer-events-none absolute z-20 hidden w-[235px] rounded-md p-2.5 sm:block"
              style={{
                left: Math.min(
                  Math.max(pointer.x + 14, 8),
                  (mapContainerRef.current?.clientWidth ?? 600) - 245
                ),
                top: Math.min(
                  Math.max(pointer.y + 14, 8),
                  (mapContainerRef.current?.clientHeight ?? 320) - 135
                ),
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold leading-tight text-[var(--sg-text)] text-xs">
                    {hoveredRegion.name}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--sg-muted)]">
                    {hoveredMapping?.encounterMaps.length ?? 0} area{(hoveredMapping?.encounterMaps.length ?? 0) === 1 ? '' : 's'}
                    {hoveredStats.minLevel != null && ` · ${formatLevelRange(hoveredStats.minLevel, hoveredStats.maxLevel)}`}
                  </p>
                </div>
                <StatusDot status={getRegionNuzlockeStatus(hoveredMapping?.encounterMaps ?? [])} />
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-teal)]">
                  {hoveredStats.encounterCount} species
                </span>
                {hoveredStats.trainerCount > 0 && (
                  <span className="rounded bg-[var(--sg-amber-soft)] px-1.5 py-0.5 font-mono-data text-[var(--sg-amber-bright)]">
                    {hoveredStats.defeatedCount}/{hoveredStats.trainerCount} trainers
                  </span>
                )}
                {hoveredStats.isGym && (
                  <span className="rounded bg-[var(--sg-danger-soft)] px-1.5 py-0.5 font-semibold text-[var(--sg-danger)]">
                    Gym
                  </span>
                )}
              </div>

              {hoveredStats.topSprites.length > 0 && (
                <div className="mt-2 flex items-center gap-1 border-t border-[var(--sg-border)] pt-1.5">
                  {hoveredStats.topSprites.map((s) => {
                    const resolved = resolveSpecies(core, s.constant);
                    return (
                      <PokemonSprite
                        key={s.constant}
                        src={s.sprite ?? resolved?.sprite}
                        alt={s.name}
                        size={28}
                        className="rounded bg-[var(--sg-bg-subtle)]"
                      />
                    );
                  })}
                  {hoveredStats.encounterCount > 4 && (
                    <span className="ml-auto font-mono-data text-[10px] text-[var(--sg-muted)]">
                      +{hoveredStats.encounterCount - 4}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Off-Map Dock Strip: Islands, Dungeons, Underwater & Special Areas */}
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
          <span className="text-[11px] text-[var(--sg-muted)]">
            Areas outside the 28×15 main region map
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {core.mapRegions.offMap.map((area) => {
            const mapping = core.locationMap.regions[area.id];
            const stats = regionStats.get(area.id);
            const isSelected = selectedRegionId === area.id;
            const isMatched = highlightedRegionIds.has(area.id);
            const nuzStatus = getRegionNuzlockeStatus(mapping?.encounterMaps ?? []);
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => onSelectRegion(area.id)}
                className={`flex flex-col items-start gap-1 rounded-md border px-2.5 py-2 text-left transition-colors ${
                  isSelected || isMatched
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]'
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
  );
}
