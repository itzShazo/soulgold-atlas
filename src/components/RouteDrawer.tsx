import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Backpack,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Swords,
  X,
} from 'lucide-react';
import {
  type AtlasCoreData,
  resolveAbility,
  resolveItem,
  resolveMove,
  resolveSpecies,
} from '../lib/data';
import {
  formatLevelRange,
  formatMethodLabel,
  formatSpread,
  prettifyConstant,
} from '../lib/format';
import { type EncounterStatus, type MonLifeStatus, useNuzlocke } from '../lib/nuzlocke';
import { buildHref, pokemonHref } from '../lib/router';
import {
  SPECIAL_ENCOUNTERS_BY_REGION,
  type SpecialEncounter,
} from '../lib/special-encounters';
import { useUi } from '../lib/ui-state';
import {
  type Difficulty,
  type EncounterMon,
  type TrainerEntry,
  type TrainerPartyMon,
  getFishingRod,
  trainerKey,
} from '../lib/types';
import { DupesBadge, ItemIcon, PanelEmpty, PokemonSprite, StatusDot, TypeBadge } from './Badges';

type DrawerTab = 'encounters' | 'trainers' | 'items';

function SpecialEncounterCard({
  core,
  se,
}: {
  core: AtlasCoreData;
  se: SpecialEncounter;
}) {
  const options = useMemo(() => {
    const constants = [se.speciesConstant, ...(se.relatedSpecies ?? [])];
    const seen = new Set<string>();
    const list: Array<{
      constant: string;
      slug: string;
      name: string;
      sprite: string | null;
      types: string[];
      note?: string;
    }> = [];
    for (const c of constants) {
      if (!c || seen.has(c)) continue;
      seen.add(c);
      const sp = resolveSpecies(core, c);
      if (!sp) continue;
      list.push({
        constant: sp.constant,
        slug: sp.slug,
        name: sp.name,
        sprite: sp.sprite,
        types: sp.types,
        note: se.speciesNotes?.[sp.constant],
      });
    }
    return list;
  }, [core, se]);

  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(0);
  }, [se.id]);

  const safeIdx = options.length > 0 ? idx % options.length : 0;
  const active = options[safeIdx] ?? null;
  const hasMultiple = options.length > 1;

  return (
    <li className="flex flex-col gap-2 px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="text-xs font-bold text-[var(--sg-text)]">{se.label}</span>
          <span className="rounded border border-[var(--sg-amber)]/40 bg-[var(--sg-amber-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sg-amber-bright)]">
            {se.kind}
          </span>
        </div>

        {hasMultiple && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev - 1 + options.length) % options.length)}
              className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-0.5 text-[var(--sg-text-secondary)] hover:border-[var(--sg-amber)] hover:text-[var(--sg-amber-bright)]"
              aria-label={`Previous ${se.label} option`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[34px] text-center font-mono-data text-[10px] text-[var(--sg-muted)]">
              {safeIdx + 1}/{options.length}
            </span>
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev + 1) % options.length)}
              className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-0.5 text-[var(--sg-text-secondary)] hover:border-[var(--sg-amber)] hover:text-[var(--sg-amber-bright)]"
              aria-label={`Next ${se.label} option`}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {active && (
        <div className="flex items-center gap-2.5 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-2">
          <PokemonSprite src={active.sprite} alt={active.name} size={36} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={pokemonHref(active.slug)}
                className="truncate text-xs font-bold text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)] hover:underline"
              >
                {active.name}
              </a>
              {active.note && (
                <span className="rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 font-mono-data text-[9px] font-semibold text-[var(--sg-teal)]">
                  {active.note}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {active.types.map((t) => (
                <TypeBadge key={t} type={t} compact />
              ))}
            </div>
          </div>
          <a
            href={pokemonHref(active.slug)}
            className="shrink-0 text-[10px] font-semibold text-[var(--sg-teal)] hover:underline"
          >
            Dex →
          </a>
        </div>
      )}

      {hasMultiple && (
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {options.map((opt, i) => {
            const selected = i === safeIdx;
            return (
              <button
                key={opt.constant}
                type="button"
                onClick={() => setIdx(i)}
                title={opt.note ? `${opt.name} (${opt.note})` : opt.name}
                className={`flex shrink-0 items-center justify-center rounded border p-0.5 transition-colors ${
                  selected
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]'
                    : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] hover:border-[var(--sg-border-strong)]'
                }`}
              >
                <PokemonSprite src={opt.sprite} alt={opt.name} size={24} />
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-end justify-between gap-2">
        <p className="text-[11px] leading-snug text-[var(--sg-text-secondary)]">
          {se.condition}
        </p>
        <a
          href={buildHref('guides', null, {
            doc: se.guideSlug,
            section: se.guideSection,
          })}
          className="shrink-0 text-[11px] font-semibold text-[var(--sg-teal)] hover:underline"
        >
          Guide →
        </a>
      </div>
    </li>
  );
}

export function RouteDrawer({
  core,
  regionId,
  initialSubMap,
  initialTab,
  onClose,
  embedded = false,
}: {
  core: AtlasCoreData;
  regionId: string;
  initialSubMap?: string | null;
  initialTab?: DrawerTab | null;
  onClose: () => void;
  embedded?: boolean;
}) {
  const {
    difficulty: globalDifficulty,
    timeOfDay: globalTime,
    openEntity,
    entityDrawer,
    searchOpen,
  } = useUi();
  const {
    activeRun,
    setEncounter,
    clearEncounter,
    toggleTrainerDefeated,
    toggleBadge,
    isDupeSpecies,
  } = useNuzlocke();

  const region = core.regionById.get(regionId);
  const mapping = core.locationMap.regions[regionId];
  const encounterMaps = mapping?.encounterMaps ?? [];
  const specialEncounters = SPECIAL_ENCOUNTERS_BY_REGION.get(regionId) ?? [];
  const hasAnyEncounters = encounterMaps.length > 0 || specialEncounters.length > 0;
  const trainerLocations = mapping?.trainerLocations ?? [];
  const regionItems = core.itemsByRegionId.get(regionId) ?? [];
  const regionMachines = core.machinesByRegionId.get(regionId) ?? [];

  const [tab, setTab] = useState<DrawerTab>(() => {
    if (initialTab) return initialTab;
    if (hasAnyEncounters) return 'encounters';
    if (trainerLocations.length > 0) return 'trainers';
    return 'items';
  });

  const [selectedMapKey, setSelectedMapKey] = useState<string>(() => {
    if (initialSubMap && encounterMaps.includes(initialSubMap)) return initialSubMap;
    return encounterMaps[0] ?? '';
  });

  const [localTime, setLocalTime] = useState<'Day' | 'Night'>(globalTime);
  const [localDiff, setLocalDiff] = useState<Difficulty>(globalDifficulty);

  useEffect(() => {
    setLocalTime(globalTime);
  }, [globalTime]);

  useEffect(() => {
    setLocalDiff(globalDifficulty);
  }, [globalDifficulty]);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
    else if (hasAnyEncounters) setTab('encounters');
    else if (trainerLocations.length > 0) setTab('trainers');
    else setTab('items');
    if (initialSubMap && encounterMaps.includes(initialSubMap)) {
      setSelectedMapKey(initialSubMap);
    } else {
      setSelectedMapKey(encounterMaps[0] ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionId, initialSubMap, initialTab]);

  // Close drawer on Escape only when no higher-priority overlay is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !entityDrawer && !searchOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, entityDrawer, searchOpen]);

  const activeEncounter = selectedMapKey ? core.encounterByMap.get(selectedMapKey) ?? null : null;
  const activeEncounterRec = selectedMapKey ? activeRun.encounters[selectedMapKey] : undefined;

  const activeVariant = useMemo(() => {
    if (!activeEncounter) return null;
    return (
      activeEncounter.variants.find((v) => v.time === localTime) ??
      activeEncounter.variants.find((v) => v.time === 'Day') ??
      activeEncounter.variants[0] ??
      null
    );
  }, [activeEncounter, localTime]);

  // Build trainer list grouped by sub-location, deduplicating Normal/Hard by constant
  const { groupedTrainers, hasAnyHard } = useMemo(() => {
    let anyHard = false;
    const groups: Array<{
      location: string;
      trainers: Array<{ chosen: TrainerEntry; hasHard: boolean; hasNormal: boolean }>;
    }> = [];

    for (const loc of trainerLocations) {
      const list = core.trainersByLocation.get(loc) ?? [];
      const order: string[] = [];
      const byConst = new Map<string, TrainerEntry[]>();
      for (const tr of list) {
        if (tr.difficulty === 'Hard') anyHard = true;
        if (!byConst.has(tr.constant)) {
          order.push(tr.constant);
          byConst.set(tr.constant, [tr]);
        } else {
          byConst.get(tr.constant)!.push(tr);
        }
      }
      const entries = order.map((c) => {
        const variants = byConst.get(c)!;
        const hard = variants.find((v) => v.difficulty === 'Hard');
        const normal = variants.find((v) => v.difficulty === 'Normal');
        const chosen = localDiff === 'Hard' ? hard ?? normal! : normal ?? hard!;
        return { chosen, hasHard: Boolean(hard), hasNormal: Boolean(normal) };
      });
      if (entries.length > 0) groups.push({ location: loc, trainers: entries });
    }
    return { groupedTrainers: groups, hasAnyHard: anyHard };
  }, [trainerLocations, core.trainersByLocation, localDiff]);

  const totalTrainerCount = groupedTrainers.reduce((sum, g) => sum + g.trainers.length, 0);
  const totalItemCount = regionItems.length + regionMachines.length;

  // Map trainer constant → badge slot if it's a fixed Gym leader
  const badgeSlotByConstant = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of core.gymCaps.badges) {
      if (b.constant) m.set(b.constant, b.slot);
    }
    for (const t of core.gymCaps.scaledPool.tiers) {
      for (const l of t.leaders) {
        if (!m.has(l.constant)) m.set(l.constant, t.slot);
      }
    }
    return m;
  }, [core.gymCaps]);

  if (!region) return null;

  const innerContent = (
    <>
        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-pixel text-sm uppercase tracking-wide text-[var(--sg-amber-bright)]">
                {region.name}
              </h2>
              {region.kind === 'offmap' && (
                <span className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 text-[9px] uppercase text-[var(--sg-muted)]">
                  Off-map
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--sg-muted)]">
              {encounterMaps.length} encounter area{encounterMaps.length === 1 ? '' : 's'} ·{' '}
              {totalTrainerCount} trainer{totalTrainerCount === 1 ? '' : 's'} ·{' '}
              {totalItemCount} item{totalItemCount === 1 ? '' : 's'}/TM{totalItemCount === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pokenav-btn rounded p-1.5 text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Primary Tabs */}
        <nav className="flex border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 pt-1.5">
          {(
            [
              {
                id: 'encounters',
                label: 'Encounters',
                icon: Compass,
                count: encounterMaps.length + (SPECIAL_ENCOUNTERS_BY_REGION.get(regionId)?.length ?? 0),
              },
              { id: 'trainers', label: 'Trainers', icon: Swords, count: totalTrainerCount },
              { id: 'items', label: 'Items & TMs', icon: Backpack, count: totalItemCount },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-t border-x border-t px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] text-[var(--sg-amber-bright)] -mb-[1px]'
                    : 'border-transparent text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                <span className="rounded bg-[var(--sg-bg)]/60 px-1.5 py-0.5 font-mono-data text-[10px]">
                  {t.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5">
          {/* ---------------- ENCOUNTERS TAB ---------------- */}
          {tab === 'encounters' && (
            <div className="flex flex-col gap-3.5">
              {/* Static Legendary / Mythical / Gift / Trade Encounters */}
              {(SPECIAL_ENCOUNTERS_BY_REGION.get(regionId)?.length ?? 0) > 0 && (
                <div className="overflow-hidden rounded-md border border-[var(--sg-amber)]/45 bg-[var(--sg-surface)]">
                  <div className="flex items-center justify-between border-b border-[var(--sg-amber)]/35 bg-[var(--sg-amber-soft)] px-3 py-1.5">
                    <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-amber-bright)]">
                      <Sparkles className="h-3 w-3" /> Static, Gift &amp; Special
                    </span>
                    <span className="font-mono-data text-[10px] text-[var(--sg-amber-bright)]">
                      {SPECIAL_ENCOUNTERS_BY_REGION.get(regionId)!.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-[var(--sg-border)]/70">
                    {SPECIAL_ENCOUNTERS_BY_REGION.get(regionId)!.map((se) => (
                      <SpecialEncounterCard key={se.id} core={core} se={se} />
                    ))}
                  </ul>
                </div>
              )}

              {encounterMaps.length === 0 ? (
                (SPECIAL_ENCOUNTERS_BY_REGION.get(regionId)?.length ?? 0) === 0 ? (
                  <PanelEmpty
                    icon={<Compass className="h-6 w-6" />}
                    title="No wild encounters here"
                    description="Check the Trainers or Items & TMs tabs for activities in this location."
                  />
                ) : null
              ) : (
                <>
                  {/* Sub-area switcher (handles duplicate names like Route 34 / Foggy Shore & dungeon floors) */}
                  {encounterMaps.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {encounterMaps.map((mKey) => {
                        const info = core.locationMap.encounters[mKey];
                        const status = activeRun.encounters[mKey]?.status ?? 'pending';
                        const active = selectedMapKey === mKey;
                        return (
                          <button
                            key={mKey}
                            type="button"
                            onClick={() => setSelectedMapKey(mKey)}
                            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              active
                                ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                                : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-text-secondary)] hover:bg-[var(--sg-surface-hover)]'
                            }`}
                          >
                            <StatusDot status={status} size="xs" />
                            {info?.subAreaLabel ?? info?.displayName ?? mKey}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Nuzlocke Route Encounter Control Bar */}
                  {selectedMapKey && (
                    <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-surface)] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-teal)]">
                            Nuzlocke Encounter
                          </span>
                          <span className="text-[11px] text-[var(--sg-muted)]">
                            {core.locationMap.encounters[selectedMapKey]?.subAreaLabel ?? selectedMapKey}
                          </span>
                        </div>
                        {activeEncounterRec && (
                          <button
                            type="button"
                            onClick={() => clearEncounter(selectedMapKey)}
                            className="inline-flex items-center gap-1 text-[10px] text-[var(--sg-muted)] hover:text-[var(--sg-danger)]"
                            title="Reset encounter log for this area"
                          >
                            <RotateCcw className="h-3 w-3" /> Reset
                          </button>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(['pending', 'caught', 'missed', 'skipped'] as EncounterStatus[]).map((st) => {
                          const current = activeEncounterRec?.status ?? 'pending';
                          const active = current === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setEncounter(selectedMapKey, { status: st })}
                              className={`rounded border px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                                active
                                  ? st === 'caught'
                                    ? 'border-[var(--sg-success)] bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                                    : st === 'missed'
                                      ? 'border-[var(--sg-danger)] bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                                      : st === 'skipped'
                                        ? 'border-[var(--sg-muted)] bg-[var(--sg-bg-subtle)] text-[var(--sg-text)]'
                                        : 'border-[var(--sg-teal)] bg-[var(--sg-teal-soft)] text-[var(--sg-teal)]'
                                  : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>

                      {activeEncounterRec?.status === 'caught' && (
                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={activeEncounterRec.nickname ?? ''}
                            onChange={(e) => setEncounter(selectedMapKey, { nickname: e.target.value })}
                            placeholder="Nickname (optional)"
                            className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
                          />
                          <div className="flex overflow-hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]">
                            {(['alive', 'boxed', 'dead'] as MonLifeStatus[]).map((ls) => {
                              const active = (activeEncounterRec.lifeStatus ?? 'alive') === ls;
                              return (
                                <button
                                  key={ls}
                                  type="button"
                                  onClick={() => setEncounter(selectedMapKey, { lifeStatus: ls })}
                                  className={`flex-1 py-1 text-[11px] font-semibold capitalize ${
                                    active
                                      ? ls === 'alive'
                                        ? 'bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                                        : ls === 'dead'
                                          ? 'bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                                          : 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                                      : 'text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                                  }`}
                                >
                                  {ls}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Day / Night switcher only when species actually differ between Day and Night */}
                  {(() => {
                    if (!activeEncounter?.hasTimeVariants) return null;
                    const dayV = activeEncounter.variants.find((v) => v.time === 'Day');
                    const nightV = activeEncounter.variants.find((v) => v.time === 'Night');
                    if (!dayV || !nightV) return null;
                    const daySet = new Set(
                      dayV.methods.flatMap((m) =>
                        m.mons.filter((x) => x.hasSpecies && x.species !== 'SPECIES_NONE').map((x) => x.species)
                      )
                    );
                    const nightSet = new Set(
                      nightV.methods.flatMap((m) =>
                        m.mons.filter((x) => x.hasSpecies && x.species !== 'SPECIES_NONE').map((x) => x.species)
                      )
                    );
                    const differs =
                      daySet.size !== nightSet.size || [...daySet].some((sp) => !nightSet.has(sp));
                    if (!differs) return null;
                    return (
                      <div className="flex items-center justify-between rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-1.5">
                        <span className="text-[11px] text-[var(--sg-muted)]">
                          Day / Night species differ here
                        </span>
                        <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)]">
                          <button
                            type="button"
                            onClick={() => setLocalTime('Day')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium ${
                              localTime === 'Day'
                                ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                                : 'text-[var(--sg-muted)]'
                            }`}
                          >
                            <Sun className="h-3 w-3" /> Day
                          </button>
                          <button
                            type="button"
                            onClick={() => setLocalTime('Night')}
                            className={`inline-flex items-center gap-1 border-l border-[var(--sg-border)] px-2.5 py-1 text-[11px] font-medium ${
                              localTime === 'Night'
                                ? 'bg-[var(--sg-info-soft)] text-[var(--sg-info)]'
                                : 'text-[var(--sg-muted)]'
                            }`}
                          >
                            <Moon className="h-3 w-3" /> Night
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Encounter method groups */}
                  {activeVariant?.methods.map((method) => {
                    const isFishing = method.key === 'fishing_mons' || /fishing/i.test(method.method);
                    if (isFishing) {
                      const rods: Record<string, Array<{ mon: EncounterMon; idx: number }>> = {
                        'Old Rod': [],
                        'Good Rod': [],
                        'Super Rod': [],
                      };
                      method.mons.forEach((mon, idx) => {
                        const rod = getFishingRod(idx);
                        rods[rod]!.push({ mon, idx });
                      });
                      return (
                        <div key={method.key} className="flex flex-col gap-3">
                          {Object.entries(rods).map(([rodName, items]) => {
                            const valid = items.filter(
                              (x) => x.mon.hasSpecies && x.mon.species !== 'SPECIES_NONE'
                            );
                            if (valid.length === 0) return null;
                            return (
                              <EncounterTableGroup
                                key={rodName}
                                title={rodName}
                                mons={valid.map((v) => v.mon)}
                                core={core}
                                selectedMapKey={selectedMapKey}
                                caughtSpecies={activeEncounterRec?.status === 'caught' ? activeEncounterRec.speciesConstant : undefined}
                                isDupeSpecies={(c) => isDupeSpecies(c, core.reverseSpecies, selectedMapKey)}
                                onMarkCaught={(c) =>
                                  setEncounter(selectedMapKey, {
                                    status: 'caught',
                                    speciesConstant: c,
                                    lifeStatus: 'alive',
                                  })
                                }
                              />
                            );
                          })}
                        </div>
                      );
                    }
                    const validMons = method.mons.filter(
                      (m) => m.hasSpecies && m.species !== 'SPECIES_NONE'
                    );
                    if (validMons.length === 0) return null;
                    return (
                      <EncounterTableGroup
                        key={method.key}
                        title={formatMethodLabel(method.method)}
                        mons={validMons}
                        core={core}
                        selectedMapKey={selectedMapKey}
                        caughtSpecies={activeEncounterRec?.status === 'caught' ? activeEncounterRec.speciesConstant : undefined}
                        isDupeSpecies={(c) => isDupeSpecies(c, core.reverseSpecies, selectedMapKey)}
                        onMarkCaught={(c) =>
                          setEncounter(selectedMapKey, {
                            status: 'caught',
                            speciesConstant: c,
                            lifeStatus: 'alive',
                          })
                        }
                      />
                    );
                  })}
                </>
              )}
            </div>
          )}

          {/* ---------------- TRAINERS TAB ---------------- */}
          {tab === 'trainers' && (
            <div className="flex flex-col gap-3.5">
              {groupedTrainers.length === 0 ? (
                <PanelEmpty
                  icon={<Swords className="h-6 w-6" />}
                  title="No trainers recorded here"
                  description="Try switching to Encounters or Items & TMs."
                />
              ) : (
                <>
                  {hasAnyHard && (
                    <div className="flex items-center justify-between rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-1.5">
                      <span className="text-[11px] text-[var(--sg-muted)]">
                        Boss trainers here have <strong className="text-[var(--sg-danger)]">Hard</strong> variants
                      </span>
                      <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)]">
                        <button
                          type="button"
                          onClick={() => setLocalDiff('Normal')}
                          className={`px-2.5 py-1 text-[11px] font-medium ${
                            localDiff === 'Normal'
                              ? 'bg-[var(--sg-teal-soft)] text-[var(--sg-teal)]'
                              : 'text-[var(--sg-muted)]'
                          }`}
                        >
                          Normal
                        </button>
                        <button
                          type="button"
                          onClick={() => setLocalDiff('Hard')}
                          className={`border-l border-[var(--sg-border)] px-2.5 py-1 text-[11px] font-medium ${
                            localDiff === 'Hard'
                              ? 'bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                              : 'text-[var(--sg-muted)]'
                          }`}
                        >
                          Hard
                        </button>
                      </div>
                    </div>
                  )}

                  {groupedTrainers.map((group) => (
                    <div key={group.location} className="flex flex-col gap-2.5">
                      <h3 className="flex items-center gap-2 border-b border-[var(--sg-border)] pb-1 font-pixel text-[11px] uppercase tracking-wider text-[var(--sg-teal)]">
                        <span>{group.location}</span>
                        <span className="font-mono-data text-[10px] font-normal text-[var(--sg-muted)]">
                          ({group.trainers.length})
                        </span>
                      </h3>
                      {group.trainers.map(({ chosen, hasHard }) => {
                        const key = trainerKey(chosen.constant, chosen.difficulty);
                        const defeated = Boolean(activeRun.defeatedTrainers[key]);
                        const badgeSlot = badgeSlotByConstant.get(chosen.constant);
                        const badgeEarned = badgeSlot != null && activeRun.badgesEarned.includes(badgeSlot);
                        return (
                          <TrainerCard
                            key={key}
                            trainer={chosen}
                            hasHard={hasHard}
                            defeated={defeated}
                            badgeSlot={badgeSlot}
                            badgeEarned={badgeEarned}
                            core={core}
                            onToggleDefeated={() => toggleTrainerDefeated(key)}
                            onToggleBadge={badgeSlot != null ? () => toggleBadge(badgeSlot) : undefined}
                            onOpenEntity={openEntity}
                          />
                        );
                      })}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* ---------------- ITEMS & TMS TAB ---------------- */}
          {tab === 'items' && (
            <div className="flex flex-col gap-4">
              {totalItemCount === 0 ? (
                <PanelEmpty
                  icon={<Backpack className="h-6 w-6" />}
                  title="No items or TMs recorded here"
                  description="Wild held items and global Key Items are listed on individual Pokédex and Items pages."
                />
              ) : (
                <>
                  {regionMachines.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="font-pixel text-[11px] uppercase tracking-wider text-[var(--sg-amber-bright)]">
                        TMs &amp; HMs ({regionMachines.length})
                      </h3>
                      <div className="flex flex-col gap-1.5">
                        {regionMachines.map(({ machine, map, source }, idx) => (
                          <button
                            key={`${machine.slug}-${map}-${idx}`}
                            type="button"
                            onClick={() => openEntity({ kind: 'machine', key: machine.slug })}
                            className="flex items-center justify-between gap-2 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-3 py-2 text-left hover:border-[var(--sg-amber)] hover:bg-[var(--sg-surface-hover)]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono-data text-xs font-bold text-[var(--sg-amber-bright)]">
                                  {machine.label}
                                </span>
                                <span className="truncate text-xs font-semibold text-[var(--sg-text)]">
                                  {machine.moveName}
                                </span>
                                <TypeBadge type={machine.type} compact />
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-[var(--sg-muted)]">
                                {map} · {source}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regionItems.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="font-pixel text-[11px] uppercase tracking-wider text-[var(--sg-teal)]">
                        Items ({regionItems.length})
                      </h3>
                      <div className="flex flex-col gap-1.5">
                        {regionItems.map(({ item, map, source }, idx) => (
                          <button
                            key={`${item.constant}-${map}-${idx}`}
                            type="button"
                            onClick={() => openEntity({ kind: 'item', key: item.constant })}
                            className="flex items-center gap-2.5 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-3 py-2 text-left hover:border-[var(--sg-teal)] hover:bg-[var(--sg-surface-hover)]"
                          >
                            <ItemIcon src={item.itemIcon} alt={item.name} size={24} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[var(--sg-text)]">
                                {item.name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--sg-muted)]">
                                {map} · {source}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
    </>
  );

  if (embedded) {
    return (
      <div
        key={regionId}
        className="animate-panel-fade flex h-full flex-col overflow-hidden"
        role="region"
        aria-label={`${region.name} details`}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-end lg:sticky lg:top-[98px] lg:z-20 lg:block lg:w-[390px] xl:w-[430px] lg:shrink-0 lg:self-start"
      role="region"
      aria-label={`${region.name} details`}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--sg-backdrop)] backdrop-blur-[1px] lg:hidden"
        aria-label="Close route drawer"
      />
      <aside className="pokenav-panel animate-sheet-in relative z-10 flex h-[86vh] w-full flex-col overflow-hidden rounded-t-xl lg:h-[calc(100vh-114px)] lg:rounded-xl">
        {innerContent}
      </aside>
    </div>
  );
}

function EncounterTableGroup({
  title,
  mons,
  core,
  caughtSpecies,
  isDupeSpecies,
  onMarkCaught,
}: {
  title: string;
  mons: EncounterMon[];
  core: AtlasCoreData;
  selectedMapKey: string;
  caughtSpecies?: string;
  isDupeSpecies: (constant: string) => boolean;
  onMarkCaught: (constant: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-[var(--sg-border)] bg-[var(--sg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-1.5">
        <span className="font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-text)]">
          {title}
        </span>
        <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
          {mons.length} slot{mons.length === 1 ? '' : 's'}
        </span>
      </div>
      <ul className="divide-y divide-[var(--sg-border)]/70">
        {mons.map((mon, idx) => {
          const sp = resolveSpecies(core, mon.species);
          const dupe = isDupeSpecies(mon.species);
          const isThisCaught = caughtSpecies === mon.species;
          return (
            <li
              key={`${mon.species}-${idx}`}
              className={`flex items-center gap-2.5 px-3 py-2 transition-colors ${
                isThisCaught
                  ? 'bg-[var(--sg-success-soft)]/50'
                  : 'hover:bg-[var(--sg-surface-hover)]/60'
              }`}
            >
              {sp ? (
                <a
                  href={pokemonHref(sp.slug)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 group"
                >
                  <PokemonSprite src={mon.sprite ?? sp.sprite} alt={mon.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-semibold text-[var(--sg-text)] group-hover:text-[var(--sg-amber-bright)] group-hover:underline">
                        {mon.name}
                      </span>
                      {dupe && !isThisCaught && <DupesBadge />}
                      {isThisCaught && (
                        <span className="rounded bg-[var(--sg-success-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sg-success)]">
                          Caught
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--sg-bg)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(mon.rate, 100)}%`,
                            backgroundColor: mon.rate >= 25 ? '#49b3ad' : mon.rate >= 10 ? '#e7b14a' : '#e4746b',
                          }}
                        />
                      </div>
                      <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                        {formatLevelRange(mon.minLevel, mon.maxLevel)}
                      </span>
                    </div>
                  </div>
                </a>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <PokemonSprite src={mon.sprite} alt={mon.name} size={36} />
                  <span className="text-xs text-[var(--sg-text)]">{mon.name}</span>
                </div>
              )}

              <span className="w-10 text-right font-mono-data text-xs font-semibold text-[var(--sg-amber-bright)]">
                {mon.rate}%
              </span>

              <button
                type="button"
                onClick={() => onMarkCaught(mon.species)}
                className={`rounded border p-1 transition-colors ${
                  isThisCaught
                    ? 'border-[var(--sg-success)] bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                    : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:border-[var(--sg-success)] hover:text-[var(--sg-success)]'
                }`}
                title={`Mark ${mon.name} as this area's Nuzlocke catch`}
                aria-label={`Mark ${mon.name} caught`}
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TrainerCard({
  trainer,
  hasHard,
  defeated,
  badgeSlot,
  badgeEarned,
  core,
  onToggleDefeated,
  onToggleBadge,
  onOpenEntity,
}: {
  trainer: TrainerEntry;
  hasHard: boolean;
  defeated: boolean;
  badgeSlot?: number;
  badgeEarned: boolean;
  core: AtlasCoreData;
  onToggleDefeated: () => void;
  onToggleBadge?: () => void;
  onOpenEntity: (target: { kind: 'move' | 'ability' | 'item' | 'machine'; key: string }) => void;
}) {
  return (
    <article
      className={`overflow-hidden rounded-md border transition-colors ${
        defeated
          ? 'border-[var(--sg-success)]/45 bg-[var(--sg-surface)]/70'
          : 'border-[var(--sg-border)] bg-[var(--sg-surface)]'
      }`}
    >
      <div className="flex items-center gap-3 border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-2">
        <PokemonSprite
          src={trainer.sprite}
          alt={trainer.displayName}
          size={42}
          className="rounded border border-[var(--sg-border)] bg-[var(--sg-surface)]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className={`text-sm font-bold ${defeated ? 'line-through text-[var(--sg-muted)]' : 'text-[var(--sg-text)]'}`}>
              {trainer.displayName}
            </h4>
            {trainer.difficulty === 'Hard' && (
              <span className="rounded bg-[var(--sg-danger-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sg-danger)]">
                Hard
              </span>
            )}
            {hasHard && trainer.difficulty === 'Normal' && (
              <span className="rounded border border-[var(--sg-danger)]/40 px-1.5 py-0.5 text-[9px] font-semibold text-[var(--sg-danger)]">
                Has Hard
              </span>
            )}
          </div>
          <p className="font-mono-data text-[10px] text-[var(--sg-muted)]">
            {trainer.party.length} Pokémon · Avg Lv {trainer.averageLevel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleBadge && badgeSlot != null && (
            <button
              type="button"
              onClick={onToggleBadge}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                badgeEarned
                  ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                  : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-muted)] hover:border-[var(--sg-amber)]'
              }`}
              title={`Toggle Badge ${badgeSlot} earned`}
            >
              <Award className="h-3 w-3" /> B{badgeSlot}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleDefeated}
            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
              defeated
                ? 'border-[var(--sg-success)] bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-muted)] hover:border-[var(--sg-success)] hover:text-[var(--sg-success)]'
            }`}
            title="Mark trainer defeated"
          >
            <Check className="h-3 w-3" />
            {defeated ? 'Done' : 'Defeat'}
          </button>
        </div>
      </div>

      <div className="divide-y divide-[var(--sg-border)]/60">
        {trainer.party.map((mon, idx) => (
          <PartyMonRow
            key={`${mon.constant}-${idx}`}
            mon={mon}
            core={core}
            onOpenEntity={onOpenEntity}
          />
        ))}
      </div>
    </article>
  );
}

function PartyMonRow({
  mon,
  core,
  onOpenEntity,
}: {
  mon: TrainerPartyMon;
  core: AtlasCoreData;
  onOpenEntity: (target: { kind: 'move' | 'ability' | 'item' | 'machine'; key: string }) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const sp = resolveSpecies(core, mon.constant);
  const item = mon.itemConstant ? resolveItem(core, mon.itemConstant) : mon.itemName ? resolveItem(core, mon.itemName) : null;
  const ability = mon.ability ? resolveAbility(core, mon.ability) : null;
  const evText = formatSpread(mon.evs);
  const ivText = formatSpread(mon.ivs);
  const hasDetails = Boolean(mon.nature || evText || ivText);

  return (
    <div className="px-3 py-2.5">
      <div className="flex items-start gap-2.5">
        {sp ? (
          <a href={pokemonHref(sp.slug)} className="shrink-0">
            <PokemonSprite src={mon.sprite ?? sp.sprite} alt={mon.displayName} size={42} />
          </a>
        ) : (
          <PokemonSprite src={mon.sprite} alt={mon.displayName} size={42} />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {sp ? (
                <a
                  href={pokemonHref(sp.slug)}
                  className="text-xs font-bold text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)] hover:underline"
                >
                  {mon.displayName}
                </a>
              ) : (
                <span className="text-xs font-bold text-[var(--sg-text)]">{mon.displayName}</span>
              )}
              <span className="font-mono-data text-[11px] font-semibold text-[var(--sg-amber-bright)]">
                Lv {mon.level}
              </span>
              {mon.itemName && (
                <button
                  type="button"
                  onClick={() => {
                    if (item) onOpenEntity({ kind: 'item', key: item.constant });
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--sg-text-secondary)] hover:border-[var(--sg-amber)]"
                  title={mon.itemDescription || mon.itemName}
                >
                  <ItemIcon src={mon.itemIcon ?? item?.itemIcon} alt={mon.itemName} size={14} />
                  {mon.itemName}
                </button>
              )}
            </div>

            {hasDetails && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-[var(--sg-muted)] hover:bg-[var(--sg-surface-hover)] hover:text-[var(--sg-text)]"
                title="Toggle IVs, EVs, and Nature"
              >
                {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                Stats
              </button>
            )}
          </div>

          {/* Ability + Innates */}
          <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
            {mon.ability && (
              <button
                type="button"
                onClick={() => {
                  if (ability) onOpenEntity({ kind: 'ability', key: ability.constant });
                }}
                className="rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 font-medium text-[var(--sg-teal)] hover:underline"
              >
                {mon.ability}
              </button>
            )}
            {mon.innates
              .filter((inn) => inn && inn !== 'ABILITY_NONE')
              .map((inn, idx) => {
                const resolved = resolveAbility(core, inn);
                const label = resolved?.name ?? prettifyConstant(inn, 'ABILITY_');
                const unlockLv = [75, 85, 95][idx];
                return (
                  <button
                    key={`${inn}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (resolved) onOpenEntity({ kind: 'ability', key: resolved.constant });
                    }}
                    className="inline-flex items-center gap-0.5 rounded border border-[var(--sg-amber)]/35 bg-[var(--sg-amber-soft)] px-1.5 py-0.5 text-[var(--sg-amber-bright)] hover:border-[var(--sg-amber)]"
                    title={unlockLv ? `Innate ability (Lv ${unlockLv})` : 'Innate ability'}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>{label}</span>
                    {unlockLv && (
                      <span className="ml-0.5 font-mono-data text-[8px] text-[var(--sg-muted)]">
                        {unlockLv}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Moves */}
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            {mon.moves.map((mvName, i) => {
              const mv = resolveMove(core, mvName);
              return (
                <button
                  key={`${mvName}-${i}`}
                  type="button"
                  onClick={() => {
                    if (mv) onOpenEntity({ kind: 'move', key: mv.constant });
                  }}
                  className="flex items-center justify-between gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-left text-[11px] text-[var(--sg-text-secondary)] hover:border-[var(--sg-border-strong)] hover:text-[var(--sg-text)]"
                >
                  <span className="truncate">{mvName}</span>
                  {mv && <TypeBadge type={mv.type} compact />}
                </button>
              );
            })}
          </div>

          {/* Expandable IVs / EVs / Nature */}
          {expanded && hasDetails && (
            <div className="mt-2 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 font-mono-data text-[10px] text-[var(--sg-text-secondary)]">
              {mon.nature && (
                <div>
                  <span className="text-[var(--sg-muted)]">Nature:</span> {mon.nature}
                </div>
              )}
              {evText && (
                <div>
                  <span className="text-[var(--sg-muted)]">EVs:</span> {evText}
                </div>
              )}
              {ivText && (
                <div>
                  <span className="text-[var(--sg-muted)]">IVs:</span> {ivText}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
