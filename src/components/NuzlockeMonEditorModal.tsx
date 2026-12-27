import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Box,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Heart,
  MapPin,
  RotateCcw,
  Search,
  Skull,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { type AtlasCoreData, loadSpeciesDetail, resolveSpecies } from '../lib/data';
import { STAT_LABELS, prettifyConstant, statBarColor } from '../lib/format';
import { type MonLifeStatus, type RouteEncounterRecord, useNuzlocke } from '../lib/nuzlocke';
import {
  MAX_EV_PER_STAT,
  MAX_EV_TOTAL,
  MAX_IV,
  NATURES,
  type StatKey,
  calculateAllStats,
  clampEvForBudget,
  defaultEvs,
  defaultIvs,
  formatNatureOption,
  getNatureMultiplier,
  resolveEvs,
  resolveIvs,
  totalEvs,
} from '../lib/pokemon-stats';
import { mapHref, pokemonHref } from '../lib/router';
import { type MoveData, type SpeciesSummary } from '../lib/types';
import { CategoryBadge, PokemonSprite, TypeBadge } from './Badges';

const INNATE_UNLOCK_LEVELS = [75, 85, 95] as const;

interface EvoOption {
  targetConstant: string;
  target: SpeciesSummary | null;
  label: string;
}

export function EvolutionControls({
  core,
  species,
  onEvolve,
  compact = false,
}: {
  core: AtlasCoreData;
  species: SpeciesSummary;
  onEvolve: (targetConstant: string, targetName: string) => void;
  compact?: boolean;
}) {
  const [options, setOptions] = useState<EvoOption[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    setExpanded(false);
    setOptions([]);
    loadSpeciesDetail(species.slug)
      .then((detail) => {
        if (!active || !detail?.evolutions?.length) return;
        const seen = new Set<string>();
        const list: EvoOption[] = [];
        for (const evo of detail.evolutions) {
          if (!evo.target || seen.has(evo.target)) continue;
          seen.add(evo.target);
          const resolved = resolveSpecies(core, evo.target);
          if (!resolved) continue;
          const shortLabel =
            evo.itemName || evo.label || prettifyConstant(evo.method, 'EVO_');
          list.push({
            targetConstant: resolved.constant,
            target: resolved,
            label: shortLabel,
          });
        }
        setOptions(list);
      })
      .catch(() => {
        if (active) setOptions([]);
      });
    return () => {
      active = false;
    };
  }, [core, species.slug]);

  if (options.length === 0) return null;

  if (options.length === 1) {
    const evo = options[0]!;
    const name = evo.target?.name ?? prettifyConstant(evo.targetConstant, 'SPECIES_');
    return (
      <button
        type="button"
        onClick={() => onEvolve(evo.targetConstant, name)}
        title={`Evolve to ${name} (${evo.label})`}
        className={`inline-flex items-center gap-1.5 rounded border border-[var(--sg-teal)]/50 bg-[var(--sg-teal-soft)] font-semibold text-[var(--sg-teal)] transition-colors hover:border-[var(--sg-teal)] ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        }`}
      >
        <ArrowUpCircle className="h-3.5 w-3.5 shrink-0" />
        <PokemonSprite src={evo.target?.sprite} alt={name} size={18} />
        <span className="truncate">Evolve → {name}</span>
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded border border-[var(--sg-teal)]/50 bg-[var(--sg-teal-soft)] font-semibold text-[var(--sg-teal)] transition-colors hover:border-[var(--sg-teal)] ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
        }`}
      >
        <ArrowUpCircle className="h-3.5 w-3.5 shrink-0" />
        <span>Evolve ({options.length})</span>
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {expanded && (
        <div className="absolute left-0 top-[calc(100%+4px)] z-30 grid max-h-60 w-64 gap-1 overflow-y-auto rounded-md border border-[var(--sg-border-strong)] bg-[var(--sg-surface)] p-1.5 shadow-xl">
          {options.map((evo) => {
            const name = evo.target?.name ?? prettifyConstant(evo.targetConstant, 'SPECIES_');
            return (
              <button
                key={evo.targetConstant}
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onEvolve(evo.targetConstant, name);
                }}
                className="flex items-center gap-2 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-left text-[10px] hover:border-[var(--sg-teal)] hover:bg-[var(--sg-surface-hover)]"
              >
                <PokemonSprite src={evo.target?.sprite} alt={name} size={20} />
                <span className="truncate font-semibold text-[var(--sg-text)]">{name}</span>
                <span className="ml-auto truncate text-[9px] text-[var(--sg-muted)]">
                  {evo.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface LearnableMoveOption {
  move: MoveData;
  sources: string[];
}

export interface NuzlockeMonEditorModalProps {
  core: AtlasCoreData;
  mapKey: string;
  label: string;
  regionId: string;
  isWild: boolean;
  rec: RouteEncounterRecord;
  defaultLevel: number;
  onClose: () => void;
  onNotify: (msg: { kind: 'ok' | 'err'; text: string }) => void;
}

export function NuzlockeMonEditorModal({
  core,
  mapKey,
  label,
  regionId,
  isWild,
  rec,
  defaultLevel,
  onClose,
  onNotify,
}: NuzlockeMonEditorModalProps) {
  const { setEncounter, evolveEncounter, undoEvolveEncounter } = useNuzlocke();
  const species = rec.speciesConstant ? resolveSpecies(core, rec.speciesConstant) : null;

  const [nickDraft, setNickDraft] = useState(rec.nickname ?? '');
  const [notesDraft, setNotesDraft] = useState(rec.notes ?? '');
  const [learnable, setLearnable] = useState<LearnableMoveOption[]>([]);
  const [learnableLoaded, setLearnableLoaded] = useState(false);
  const [activeMoveSlot, setActiveMoveSlot] = useState<number | null>(null);
  const [moveScope, setMoveScope] = useState<'learnable' | 'all'>('learnable');
  const [moveQuery, setMoveQuery] = useState('');

  useEffect(() => {
    setNickDraft(rec.nickname ?? '');
  }, [mapKey, rec.nickname]);

  useEffect(() => {
    setNotesDraft(rec.notes ?? '');
  }, [mapKey, rec.notes]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeMoveSlot !== null) setActiveMoveSlot(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMoveSlot, onClose]);

  useEffect(() => {
    let active = true;
    setLearnableLoaded(false);
    setLearnable([]);
    if (!species) {
      setLearnableLoaded(true);
      return;
    }
    loadSpeciesDetail(species.slug)
      .then((detail) => {
        if (!active) return;
        const map = new Map<string, string[]>();
        const add = (constant: string, source: string) => {
          const existing = map.get(constant);
          if (existing) {
            if (!existing.includes(source)) existing.push(source);
          } else {
            map.set(constant, [source]);
          }
        };
        for (const lu of detail.levelUp ?? []) {
          add(lu.move, lu.level <= 1 ? 'Start' : `Lv ${lu.level}`);
        }
        for (const tm of detail.tmhm ?? []) {
          const machine = core.machineByMove.get(tm);
          add(tm, machine?.label ?? 'TM');
        }
        for (const em of detail.eggMoves ?? []) {
          add(em, 'Egg');
        }
        for (const tut of detail.tutors ?? []) {
          add(tut, 'Tutor');
        }
        const options: LearnableMoveOption[] = [];
        for (const [constant, sources] of map.entries()) {
          const move = core.moveByConstant.get(constant);
          if (move) options.push({ move, sources });
        }
        setLearnable(options);
        setLearnableLoaded(true);
      })
      .catch(() => {
        if (active) setLearnableLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [core, species]);

  const allMoves = useMemo(
    () =>
      Object.values(core.moves).sort((a, b) => a.name.localeCompare(b.name)),
    [core.moves]
  );

  const filteredMoves = useMemo(() => {
    const q = moveQuery.trim().toLowerCase();
    const list: LearnableMoveOption[] =
      moveScope === 'learnable' && learnable.length > 0
        ? learnable
        : allMoves.map((move) => ({ move, sources: [] }));
    const matched = q
      ? list.filter(
          (entry) =>
            entry.move.name.toLowerCase().includes(q) ||
            entry.move.type.toLowerCase().includes(q)
        )
      : list;
    return matched.slice(0, 80);
  }, [moveQuery, moveScope, learnable, allMoves]);

  const level = rec.level ?? defaultLevel;
  const lifeStatus: MonLifeStatus = rec.lifeStatus ?? 'alive';
  const evs = resolveEvs(rec.evs);
  const ivs = resolveIvs(rec.ivs);
  const evUsed = totalEvs(evs);
  const evRemaining = Math.max(0, MAX_EV_TOTAL - evUsed);
  const moves = [0, 1, 2, 3].map((idx) => rec.moves?.[idx] ?? '');

  const abilityOptions = useMemo(() => {
    if (!species) return [];
    const seen = new Set<string>();
    const list: Array<{ constant: string; isHidden: boolean }> = [];
    for (const c of species.regularAbilities ?? []) {
      if (!c || seen.has(c)) continue;
      seen.add(c);
      list.push({ constant: c, isHidden: false });
    }
    for (const c of species.hiddenAbilities ?? []) {
      if (!c || seen.has(c)) continue;
      seen.add(c);
      list.push({ constant: c, isHidden: true });
    }
    return list;
  }, [species]);

  const selectedAbility =
    rec.ability || (abilityOptions[0]?.constant ?? '');
  const selectedAbilityData = selectedAbility
    ? core.abilityByConstant.get(selectedAbility) ?? null
    : null;
  const abilityMismatch =
    Boolean(rec.ability) &&
    abilityOptions.length > 0 &&
    !abilityOptions.some((o) => o.constant === rec.ability);

  const nature = rec.nature ?? 'Hardy';
  const calculatedStats = species
    ? calculateAllStats(species.stats, ivs, evs, level, nature, species.constant)
    : null;

  const prevEvoConstant =
    rec.evolutionHistory && rec.evolutionHistory.length > 0
      ? rec.evolutionHistory[rec.evolutionHistory.length - 1]
      : null;
  const prevEvoSpecies = prevEvoConstant ? resolveSpecies(core, prevEvoConstant) : null;

  const handleEvChange = (key: StatKey, rawValue: number) => {
    const clamped = clampEvForBudget(evs, key, rawValue);
    setEncounter(mapKey, { evs: { ...evs, [key]: clamped } });
  };

  const handleIvChange = (key: StatKey, rawValue: number) => {
    const clean = Number.isFinite(rawValue)
      ? Math.min(MAX_IV, Math.max(0, Math.round(rawValue)))
      : 0;
    setEncounter(mapKey, { ivs: { ...ivs, [key]: clean } });
  };

  const handleSetMove = (slot: number, moveConstant: string) => {
    const next = [...moves];
    next[slot] = moveConstant;
    setEncounter(mapKey, { moves: next });
    setActiveMoveSlot(null);
    setMoveQuery('');
  };

  const anyCustomIv = STAT_LABELS.some((s) => ivs[s.key] !== MAX_IV);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 sm:p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${rec.nickname || species?.name || label}`}
    >
      <div className="pokenav-panel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[var(--sg-border-strong)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[var(--sg-border)] bg-[var(--sg-surface)]">
              <PokemonSprite
                src={species?.sprite}
                alt={species?.name ?? label}
                size={48}
                className={lifeStatus === 'dead' ? 'grayscale opacity-75' : ''}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-bold text-[var(--sg-amber-bright)]">
                  {rec.nickname ? `${rec.nickname} (${species?.name ?? 'Unknown'})` : species?.name ?? 'Unknown Pokémon'}
                </h2>
                {species && (
                  <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                    #{String(species.dex).padStart(3, '0')}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {species?.types.map((t) => (
                  <TypeBadge key={t} type={t} compact />
                ))}
                <a
                  href={
                    regionId
                      ? mapHref(regionId, isWild ? mapKey : null, 'encounters')
                      : '#/map'
                  }
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-[10px] text-[var(--sg-muted)] hover:text-[var(--sg-teal)]"
                >
                  <MapPin className="h-2.5 w-2.5" /> {label}
                </a>
                {species && (
                  <a
                    href={pokemonHref(species.slug)}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--sg-teal)] hover:underline"
                  >
                    Pokédex <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-[var(--sg-muted)] hover:bg-[var(--sg-surface-hover)] hover:text-[var(--sg-text)]"
            aria-label="Close editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 text-xs">
          {/* Nickname, Level & Status */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px_auto]">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                Nickname
              </span>
              <input
                type="text"
                value={nickDraft}
                maxLength={64}
                onChange={(e) => {
                  const val = e.target.value;
                  setNickDraft(val);
                  setEncounter(mapKey, { nickname: val.trim() || undefined });
                }}
                placeholder={species?.name ?? 'Nickname…'}
                className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                  Level
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={level}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      setEncounter(mapKey, { level: Math.min(100, Math.max(1, n)) });
                    }
                  }}
                  aria-label="Level number"
                  className="w-12 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 text-right font-mono-data text-[11px] font-bold text-[var(--sg-amber-bright)] focus:border-[var(--sg-amber)] focus:outline-none"
                />
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={level}
                onChange={(e) =>
                  setEncounter(mapKey, { level: parseInt(e.target.value, 10) })
                }
                aria-label="Level slider"
                className="mt-1 w-full accent-[#e7b14a]"
              />
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                Status
              </span>
              <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)]">
                {(
                  [
                    { id: 'alive', label: 'Alive', icon: Heart },
                    { id: 'boxed', label: 'Boxed', icon: Box },
                    { id: 'dead', label: 'Dead', icon: Skull },
                  ] as const
                ).map(({ id, label: statusLabel, icon: Icon }) => {
                  const active = lifeStatus === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setEncounter(mapKey, { lifeStatus: id })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold transition-colors ${
                        active
                          ? id === 'dead'
                            ? 'bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                            : id === 'boxed'
                              ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                              : 'bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                          : 'bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:bg-[var(--sg-surface-hover)] hover:text-[var(--sg-text)]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {statusLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Evolution & Undo Row */}
          {species && (
            <div className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-2">
              <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                Evolution
              </span>
              {lifeStatus !== 'dead' && (
                <EvolutionControls
                  core={core}
                  species={species}
                  onEvolve={(targetConstant, targetName) => {
                    evolveEncounter(mapKey, targetConstant);
                    onNotify({
                      kind: 'ok',
                      text: `Evolved ${species.name} → ${targetName}.`,
                    });
                  }}
                />
              )}
              {prevEvoConstant && (
                <button
                  type="button"
                  onClick={() => {
                    const prevName =
                      prevEvoSpecies?.name ?? prettifyConstant(prevEvoConstant, 'SPECIES_');
                    undoEvolveEncounter(mapKey);
                    onNotify({
                      kind: 'ok',
                      text: `Reverted evolution back to ${prevName}.`,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--sg-amber-bright)] transition-colors hover:border-[var(--sg-amber)]"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>
                    Undo → {prevEvoSpecies?.name ?? prettifyConstant(prevEvoConstant, 'SPECIES_')}
                  </span>
                </button>
              )}
              {lifeStatus === 'dead' && !prevEvoConstant && (
                <span className="text-[10px] text-[var(--sg-muted)]">
                  Evolution disabled while in Graveyard.
                </span>
              )}
            </div>
          )}

          {/* Ability & Nature */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Ability */}
            <div className="flex flex-col gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                  Ability
                </span>
                {abilityMismatch && (
                  <span className="text-[9px] text-[var(--sg-amber-bright)]">
                    Prior form ability saved
                  </span>
                )}
              </div>
              <select
                value={selectedAbility}
                onChange={(e) => setEncounter(mapKey, { ability: e.target.value })}
                aria-label="Ability"
                className="rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sg-text)] focus:border-[var(--sg-amber)] focus:outline-none"
              >
                {abilityMismatch && rec.ability && (
                  <option value={rec.ability}>
                    {core.abilityByConstant.get(rec.ability)?.name ??
                      prettifyConstant(rec.ability, 'ABILITY_')}{' '}
                    (saved)
                  </option>
                )}
                {abilityOptions.map((opt) => {
                  const ab = core.abilityByConstant.get(opt.constant);
                  const abName = ab?.name ?? prettifyConstant(opt.constant, 'ABILITY_');
                  return (
                    <option key={opt.constant} value={opt.constant}>
                      {abName}
                      {opt.isHidden ? ' (HA)' : ''}
                    </option>
                  );
                })}
              </select>
              {selectedAbilityData?.description && (
                <p className="text-[10px] leading-snug text-[var(--sg-text-secondary)]">
                  {selectedAbilityData.description}
                </p>
              )}

              {species && species.innates.length > 0 && (
                <div className="mt-0.5 border-t border-[var(--sg-border)]/70 pt-2">
                  <div className="mb-1 inline-flex items-center gap-1 text-[9px] font-semibold uppercase text-[var(--sg-amber-bright)]">
                    <Sparkles className="h-2.5 w-2.5" /> Soul Gold Innates
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {species.innates.map((innateConst, idx) => {
                      const unlockLv = INNATE_UNLOCK_LEVELS[idx] ?? 95;
                      const unlocked = level >= unlockLv;
                      const ab = core.abilityByConstant.get(innateConst);
                      const abName = ab?.name ?? prettifyConstant(innateConst, 'ABILITY_');
                      return (
                        <span
                          key={`${innateConst}-${idx}`}
                          title={
                            ab?.description
                              ? `${abName} (Lv ${unlockLv}): ${ab.description}`
                              : `Unlocks at Lv ${unlockLv}`
                          }
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] ${
                            unlocked
                              ? 'border-[var(--sg-amber)]/60 bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                              : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-muted)]'
                          }`}
                        >
                          <span>{abName}</span>
                          <span className="rounded bg-black/20 px-1 font-mono-data text-[8px]">
                            Lv {unlockLv}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Nature */}
            <div className="flex flex-col gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3">
              <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                Nature
              </span>
              <select
                value={nature}
                onChange={(e) => setEncounter(mapKey, { nature: e.target.value })}
                aria-label="Nature"
                className="rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sg-text)] focus:border-[var(--sg-amber)] focus:outline-none"
              >
                {NATURES.map((n) => (
                  <option key={n.name} value={n.name}>
                    {formatNatureOption(n)}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {STAT_LABELS.filter((s) => s.key !== 'hp').map((s) => {
                  const mult = getNatureMultiplier(nature, s.key);
                  if (mult === 1) return null;
                  return (
                    <span
                      key={s.key}
                      className={`rounded border px-1.5 py-0.5 font-mono-data font-bold ${
                        mult > 1
                          ? 'border-[var(--sg-teal)]/50 bg-[var(--sg-teal-soft)] text-[var(--sg-teal)]'
                          : 'border-[var(--sg-danger)]/50 bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                      }`}
                    >
                      {mult > 1 ? `▲ +10% ${s.short}` : `▼ -10% ${s.short}`}
                    </span>
                  );
                })}
                {STAT_LABELS.every((s) => getNatureMultiplier(nature, s.key) === 1) && (
                  <span className="text-[10px] text-[var(--sg-muted)]">
                    No stat changes (neutral nature).
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Moveset (4 slots) */}
          <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                Moves
              </span>
              {activeMoveSlot !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveMoveSlot(null);
                    setMoveQuery('');
                  }}
                  className="text-[10px] text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
                >
                  Close picker
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {moves.map((moveConst, idx) => {
                const move = moveConst ? core.moveByConstant.get(moveConst) ?? null : null;
                const active = activeMoveSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (active) {
                        setActiveMoveSlot(null);
                        setMoveQuery('');
                      } else {
                        setActiveMoveSlot(idx);
                        setMoveQuery('');
                        if (learnable.length === 0 && learnableLoaded) setMoveScope('all');
                      }
                    }}
                    className={`flex min-h-[52px] items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]'
                        : move
                          ? 'border-[var(--sg-border)] bg-[var(--sg-surface)] hover:border-[var(--sg-amber)]/60'
                          : 'border-dashed border-[var(--sg-border-strong)] bg-[var(--sg-surface)]/50 text-[var(--sg-muted)] hover:border-[var(--sg-amber)]/60 hover:text-[var(--sg-text)]'
                    }`}
                  >
                    {move ? (
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-[var(--sg-text)]">
                            {move.name}
                          </span>
                          <TypeBadge type={move.type} compact />
                          <CategoryBadge category={move.category} />
                        </div>
                        <div className="mt-1 font-mono-data text-[10px] text-[var(--sg-muted)]">
                          Pow {move.power > 0 ? move.power : '—'} · Acc{' '}
                          {move.accuracy > 0 ? `${move.accuracy}%` : '—'} · PP {move.pp}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px] font-medium">+ Move slot {idx + 1}</span>
                    )}
                    <span className="shrink-0 font-mono-data text-[9px] text-[var(--sg-muted)]">
                      #{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeMoveSlot !== null && (
              <div className="mt-2.5 rounded-md border border-[var(--sg-border-strong)] bg-[var(--sg-surface)] p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[160px] flex-1">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sg-muted)]" />
                    <input
                      type="text"
                      value={moveQuery}
                      onChange={(e) => setMoveQuery(e.target.value)}
                      placeholder={`Search move for slot ${activeMoveSlot + 1}…`}
                      autoFocus
                      className="w-full rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] py-1 pl-7 pr-2 text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
                    />
                  </div>
                  <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)]">
                    <button
                      type="button"
                      onClick={() => setMoveScope('learnable')}
                      className={`px-2 py-1 text-[10px] font-semibold ${
                        moveScope === 'learnable'
                          ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                          : 'bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                      }`}
                    >
                      Learnable ({learnable.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoveScope('all')}
                      className={`px-2 py-1 text-[10px] font-semibold ${
                        moveScope === 'all'
                          ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                          : 'bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                      }`}
                    >
                      All ({allMoves.length})
                    </button>
                  </div>
                  {moves[activeMoveSlot] && (
                    <button
                      type="button"
                      onClick={() => handleSetMove(activeMoveSlot, '')}
                      className="rounded border border-[var(--sg-danger)]/40 bg-[var(--sg-danger-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--sg-danger)] hover:border-[var(--sg-danger)]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="mt-2 max-h-52 overflow-y-auto divide-y divide-[var(--sg-border)]/50">
                  {filteredMoves.length === 0 ? (
                    <div className="py-4 text-center text-[11px] text-[var(--sg-muted)]">
                      No matching moves.
                    </div>
                  ) : (
                    filteredMoves.map(({ move, sources }) => (
                      <button
                        key={move.constant}
                        type="button"
                        onClick={() => handleSetMove(activeMoveSlot, move.constant)}
                        className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[11px] hover:bg-[var(--sg-surface-hover)]"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate font-semibold text-[var(--sg-text)]">
                            {move.name}
                          </span>
                          <TypeBadge type={move.type} compact />
                          <CategoryBadge category={move.category} />
                        </div>
                        <div className="flex shrink-0 items-center gap-2 font-mono-data text-[10px] text-[var(--sg-muted)]">
                          {sources.length > 0 && (
                            <span className="rounded bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 text-[9px] text-[var(--sg-teal)]">
                              {sources.slice(0, 2).join(', ')}
                            </span>
                          )}
                          <span>{move.power > 0 ? move.power : '—'}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Stat Editor & EV Sliders */}
          {species && calculatedStats && (
            <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                    Stats &amp; EVs (Lv {level})
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-data text-[10px] font-bold ${
                      evRemaining === 0
                        ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                        : 'bg-[var(--sg-surface)] text-[var(--sg-teal)]'
                    }`}
                  >
                    EVs: {evUsed} / {MAX_EV_TOTAL}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {anyCustomIv && (
                    <button
                      type="button"
                      onClick={() => setEncounter(mapKey, { ivs: defaultIvs() })}
                      className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
                    >
                      31 IVs
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEncounter(mapKey, { evs: defaultEvs() })}
                    disabled={evUsed === 0}
                    className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--sg-muted)] hover:text-[var(--sg-text)] disabled:opacity-40"
                  >
                    <RotateCcw className="h-2.5 w-2.5" /> Reset EVs
                  </button>
                </div>
              </div>

              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--sg-surface)]">
                <div
                  className="h-full rounded-full bg-[var(--sg-teal)] transition-all"
                  style={{ width: `${Math.min(100, (evUsed / MAX_EV_TOTAL) * 100)}%` }}
                />
              </div>

              <div className="mt-3 flex flex-col gap-2">
                <div className="hidden grid-cols-[68px_38px_48px_1fr_52px_42px_44px] items-center gap-2 px-1 text-[9px] font-semibold uppercase text-[var(--sg-muted)] sm:grid">
                  <span>Stat</span>
                  <span className="text-right">Base</span>
                  <span className="text-right">Total</span>
                  <span>EV Slider</span>
                  <span className="text-right">EV</span>
                  <span className="text-center">Quick</span>
                  <span className="text-right">IV</span>
                </div>

                {STAT_LABELS.map(({ key, short }) => {
                  const mult = getNatureMultiplier(nature, key);
                  const baseVal = species.stats[key];
                  const actual = calculatedStats[key];
                  const evVal = evs[key];
                  const ivVal = ivs[key];
                  const maxEvHere = Math.min(MAX_EV_PER_STAT, evRemaining + evVal);
                  const barPct = Math.min(100, (actual / (key === 'hp' ? 450 : 350)) * 100);
                  const labelColor =
                    mult > 1
                      ? 'text-[var(--sg-teal)]'
                      : mult < 1
                        ? 'text-[var(--sg-danger)]'
                        : 'text-[var(--sg-text)]';

                  return (
                    <div
                      key={key}
                      className="grid grid-cols-[60px_34px_42px_1fr_48px] items-center gap-2 rounded border border-[var(--sg-border)]/60 bg-[var(--sg-surface)] px-2 py-1.5 sm:grid-cols-[68px_38px_48px_1fr_52px_42px_44px]"
                    >
                      <span className={`font-mono-data text-[11px] font-bold ${labelColor}`}>
                        {short}
                        {mult > 1 ? ' ▲' : mult < 1 ? ' ▼' : ''}
                      </span>

                      <span className="text-right font-mono-data text-[11px] text-[var(--sg-muted)]">
                        {baseVal}
                      </span>

                      <div className="text-right">
                        <div className="font-mono-data text-xs font-bold text-[var(--sg-text)]">
                          {actual}
                        </div>
                        <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-[var(--sg-bg-subtle)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: statBarColor(baseVal),
                            }}
                          />
                        </div>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={MAX_EV_PER_STAT}
                        step={4}
                        value={evVal}
                        onChange={(e) => handleEvChange(key, parseInt(e.target.value, 10))}
                        aria-label={`${short} EV slider`}
                        className="w-full accent-[#49b3ad]"
                      />

                      <input
                        type="number"
                        min={0}
                        max={MAX_EV_PER_STAT}
                        value={evVal}
                        onChange={(e) => handleEvChange(key, parseInt(e.target.value, 10))}
                        aria-label={`${short} EV value`}
                        className="w-full rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1 py-0.5 text-right font-mono-data text-[11px] text-[var(--sg-text)] focus:border-[var(--sg-teal)] focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleEvChange(key, evVal >= maxEvHere && evVal > 0 ? 0 : maxEvHere)
                        }
                        className="hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] py-0.5 text-[9px] font-semibold text-[var(--sg-muted)] hover:border-[var(--sg-teal)] hover:text-[var(--sg-teal)] sm:inline-block"
                      >
                        {evVal >= maxEvHere && evVal > 0 ? '0' : 'Max'}
                      </button>

                      <input
                        type="number"
                        min={0}
                        max={MAX_IV}
                        value={ivVal}
                        onChange={(e) => handleIvChange(key, parseInt(e.target.value, 10))}
                        aria-label={`${short} IV value`}
                        className="hidden w-full rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1 py-0.5 text-right font-mono-data text-[11px] text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none sm:block"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
              Notes
            </span>
            <textarea
              rows={2}
              maxLength={500}
              value={notesDraft}
              onChange={(e) => {
                const val = e.target.value;
                setNotesDraft(val);
                setEncounter(mapKey, { notes: val || undefined });
              }}
              placeholder="Run notes, held item plans, matchup reminders…"
              className="resize-none rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
            />
          </label>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-4 py-2.5">
          <span className="text-[10px] text-[var(--sg-muted)]">
            Changes save automatically.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] px-4 py-1.5 text-xs font-bold text-[var(--sg-amber-bright)] hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
