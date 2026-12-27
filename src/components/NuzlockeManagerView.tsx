import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { type AtlasCoreData, resolveSpecies } from '../lib/data';
import { TYPE_COLORS, normalizeTypeKey, prettifyConstant } from '../lib/format';
import { type EncounterStatus, type MonLifeStatus, computeActiveLevelCap, useNuzlocke } from '../lib/nuzlocke';
import { NUZLOCKE_ENCOUNTER_LOG_ORDER, STARTER_ENCOUNTER_KEY } from '../lib/progression';
import { buildHref, mapHref, pokemonHref } from '../lib/router';
import { STARTER_SPECIES } from '../lib/special-encounters';
import { useUi } from '../lib/ui-state';
import { PokemonSprite, StatusDot, TypeBadge } from './Badges';
import { NuzlockeMonEditorModal } from './NuzlockeMonEditorModal';

export function NuzlockeManagerView({ core }: { core: AtlasCoreData }) {
  const { difficulty } = useUi();
  const {
    state,
    activeRun,
    switchRun,
    createNewRun,
    renameRun,
    resetRun,
    deleteRun,
    toggleDupesClause,
    setEncounter,
    undoEvolveEncounter,
    clearEncounter,
    toggleBadge,
    exportJson,
    importJson,
  } = useNuzlocke();

  const [newRunName, setNewRunName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(activeRun.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [starterExpanded, setStarterExpanded] = useState(false);
  const [selectedMonKey, setSelectedMonKey] = useState<string | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<MonLifeStatus | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | EncounterStatus>('all');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const levelCap = useMemo(
    () => computeActiveLevelCap(core.gymCaps, activeRun, difficulty),
    [core.gymCaps, activeRun, difficulty]
  );

  const starterRec = activeRun.encounters[STARTER_ENCOUNTER_KEY];
  const hasStarter = starterRec?.status === 'caught';
  const showStarterGrid = !hasStarter || starterExpanded;
  const slotByKey = useMemo(
    () => new Map(NUZLOCKE_ENCOUNTER_LOG_ORDER.map((s) => [s.key, s])),
    []
  );
  const slotOrderByKey = useMemo(
    () => new Map(NUZLOCKE_ENCOUNTER_LOG_ORDER.map((s, idx) => [s.key, idx])),
    []
  );

  // Split caught encounters into Alive / Boxed / Dead, automatically sorted by progression order
  const { alive, boxed, dead, monByKey } = useMemo(() => {
    type MonTileItem = {
      mapKey: string;
      label: string;
      regionId: string;
      isWild: boolean;
      order: number;
      rec: (typeof activeRun.encounters)[string];
    };
    const a: MonTileItem[] = [];
    const b: MonTileItem[] = [];
    const d: MonTileItem[] = [];
    const byKey = new Map<string, MonTileItem>();

    for (const [mapKey, rec] of Object.entries(activeRun.encounters)) {
      if (rec.status !== 'caught') continue;
      const slot = slotByKey.get(mapKey);
      const encInfo = core.locationMap.encounters[mapKey];
      const item: MonTileItem = {
        mapKey,
        label: slot?.label ?? encInfo?.subAreaLabel ?? encInfo?.displayName ?? mapKey,
        regionId: slot?.regionId ?? encInfo?.regionId ?? '',
        isWild: Boolean(encInfo),
        order: slotOrderByKey.get(mapKey) ?? Number.MAX_SAFE_INTEGER,
        rec,
      };
      byKey.set(mapKey, item);
      const ls = rec.lifeStatus ?? 'alive';
      if (ls === 'dead') d.push(item);
      else if (ls === 'boxed') b.push(item);
      else a.push(item);
    }

    const byProgression = (x: MonTileItem, y: MonTileItem) =>
      x.order - y.order || x.label.localeCompare(y.label);
    a.sort(byProgression);
    b.sort(byProgression);
    d.sort(byProgression);

    return { alive: a, boxed: b, dead: d, monByKey: byKey };
  }, [activeRun.encounters, core.locationMap.encounters, slotByKey, slotOrderByKey]);

  const selectedMon = selectedMonKey ? monByKey.get(selectedMonKey) ?? null : null;

  const encounterRows = useMemo(() => {
    return NUZLOCKE_ENCOUNTER_LOG_ORDER.map((slot, index) => ({
      order: index + 1,
      slot,
      rec: activeRun.encounters[slot.key],
      status: (activeRun.encounters[slot.key]?.status ?? 'pending') as EncounterStatus,
    })).filter((row) => logFilter === 'all' || row.status === logFilter);
  }, [activeRun.encounters, logFilter]);

  const uniqueDexCount = core.speciesByDex.size;
  const caughtDexCount = useMemo(() => {
    const dexes = new Set<number>();
    for (const [c, v] of Object.entries(activeRun.caughtSpecies)) {
      if (!v) continue;
      const sp = core.speciesByConstant.get(c);
      if (sp) dexes.add(sp.dex);
    }
    return dexes.size;
  }, [activeRun.caughtSpecies, core.speciesByConstant]);

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soulgold-atlas-runs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner({ kind: 'ok', text: `Exported ${state.runs.length} run profile(s) to JSON.` });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importJson(text);
      if (res.ok) setBanner({ kind: 'ok', text: `Imported ${res.count} run profile(s).` });
      else setBanner({ kind: 'err', text: res.error });
    } catch {
      setBanner({ kind: 'err', text: 'Failed to read JSON file.' });
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Header & Profiles */}
      <section className="pokenav-panel rounded-lg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
              Nuzlocke Run Manager
            </h1>
            <p className="mt-1 text-xs text-[var(--sg-muted)]">
              Saved locally ·{' '}
              <strong className={difficulty === 'Hard' ? 'text-[var(--sg-danger)]' : 'text-[var(--sg-teal)]'}>
                {difficulty}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="pokenav-btn inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="pokenav-btn inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium"
            >
              <Upload className="h-3.5 w-3.5" /> Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </div>

        {banner && (
          <div
            className={`mt-3 rounded border px-3 py-1.5 text-xs ${
              banner.kind === 'ok'
                ? 'border-[var(--sg-success)]/50 bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                : 'border-[var(--sg-danger)]/50 bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Run Selector & Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--sg-border)] pt-3">
          {state.runs.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                switchRun(r.id);
                setRenameDraft(r.name);
                setRenaming(false);
                setConfirmReset(false);
                setStarterExpanded(false);
                setSelectedMonKey(null);
              }}
              className={`rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                r.id === activeRun.id
                  ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                  : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-text-secondary)] hover:bg-[var(--sg-surface-hover)]'
              }`}
            >
              {r.name}
            </button>
          ))}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newRunName.trim()) return;
              createNewRun(newRunName.trim());
              setNewRunName('');
              setBanner({ kind: 'ok', text: `Created new run "${newRunName.trim()}".` });
            }}
            className="flex items-center gap-1"
          >
            <input
              type="text"
              value={newRunName}
              onChange={(e) => setNewRunName(e.target.value)}
              placeholder="New run name…"
              className="w-36 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
            />
            <button
              type="submit"
              className="pokenav-btn inline-flex items-center gap-1 rounded px-2 py-1 text-xs"
              title="Create run profile"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--sg-text-secondary)]">
              <input
                type="checkbox"
                checked={activeRun.rules.dupesClause}
                onChange={toggleDupesClause}
                className="accent-[#e7b14a]"
              />
              Dupes Clause
            </label>

            {renaming ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  renameRun(activeRun.id, renameDraft);
                  setRenaming(false);
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  className="w-32 rounded border border-[var(--sg-amber)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-xs focus:outline-none"
                />
                <button type="submit" className="pokenav-btn rounded px-2 py-1 text-[11px]">
                  Save
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRenameDraft(activeRun.name);
                  setRenaming(true);
                  setConfirmReset(false);
                }}
                className="pokenav-btn rounded px-2 py-1 text-[11px]"
              >
                Rename
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setConfirmReset((v) => !v);
                setRenaming(false);
              }}
              className="inline-flex items-center gap-1 rounded border border-[var(--sg-danger)]/40 bg-[var(--sg-danger-soft)] px-2 py-1 text-[11px] font-medium text-[var(--sg-danger)] hover:border-[var(--sg-danger)]"
              title="Reset progress for the active run"
            >
              <RotateCcw className="h-3 w-3" /> Reset run
            </button>

            {state.runs.length > 1 && (
              <button
                type="button"
                onClick={() => deleteRun(activeRun.id)}
                className="inline-flex items-center gap-1 rounded border border-[var(--sg-danger)]/40 bg-[var(--sg-danger-soft)] px-2 py-1 text-[11px] font-medium text-[var(--sg-danger)] hover:border-[var(--sg-danger)]"
                title="Delete active run"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            )}
          </div>
        </div>

        {confirmReset && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--sg-danger)]/60 bg-[var(--sg-danger-soft)] px-3 py-2 text-xs">
            <span className="text-[var(--sg-text)]">
              Reset all data for <strong className="text-[var(--sg-danger)]">{activeRun.name}</strong>?
              Clears encounters, defeated trainers, badges, and Pokédex progress.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="pokenav-btn rounded px-2.5 py-1 text-[11px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetRun(activeRun.id);
                  setConfirmReset(false);
                  setStarterExpanded(false);
                  setSelectedMonKey(null);
                  setBanner({ kind: 'ok', text: `Reset progress for "${activeRun.name}".` });
                }}
                className="rounded border border-[var(--sg-danger)] bg-[var(--sg-danger)] px-2.5 py-1 text-[11px] font-bold text-[#09161b] hover:opacity-90"
              >
                Confirm reset
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="pokenav-panel rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--sg-muted)]">
            <Shield className="h-3.5 w-3.5 text-[var(--sg-amber)]" /> Next Cap
          </div>
          <div className="mt-1 font-mono-data text-xl font-bold text-[var(--sg-amber-bright)]">
            Lv {levelCap.level}
          </div>
          <div className="text-[11px] text-[var(--sg-muted)]">{levelCap.label}</div>
        </div>

        <div className="pokenav-panel rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--sg-muted)]">
            <Award className="h-3.5 w-3.5 text-[var(--sg-teal)]" /> Badges
          </div>
          <div className="mt-1 font-mono-data text-xl font-bold text-[var(--sg-text)]">
            {activeRun.badgesEarned.length} / 8
          </div>
          <div className="text-[11px] text-[var(--sg-muted)]">Johto League</div>
        </div>

        <div className="pokenav-panel rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--sg-muted)]">
            <Heart className="h-3.5 w-3.5 text-[var(--sg-success)]" /> Alive
          </div>
          <div className="mt-1 font-mono-data text-xl font-bold text-[var(--sg-success)]">
            {alive.length}
          </div>
          <div className="text-[11px] text-[var(--sg-muted)]">Active team</div>
        </div>

        <div className="pokenav-panel rounded-lg p-3">
          <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--sg-muted)]">
            <Box className="h-3.5 w-3.5 text-[var(--sg-amber)]" /> Box / Dead
          </div>
          <div className="mt-1 font-mono-data text-xl font-bold text-[var(--sg-text)]">
            {boxed.length} <span className="text-sm text-[var(--sg-muted)]">/</span>{' '}
            <span className="text-[var(--sg-danger)]">{dead.length}</span>
          </div>
          <div className="text-[11px] text-[var(--sg-muted)]">Stored &amp; graveyard</div>
        </div>

        <div className="pokenav-panel col-span-2 rounded-lg p-3 lg:col-span-1">
          <div className="flex items-center gap-1.5 text-[10px] uppercase text-[var(--sg-muted)]">
            <Check className="h-3.5 w-3.5 text-[var(--sg-teal)]" /> Pokédex
          </div>
          <div className="mt-1 font-mono-data text-xl font-bold text-[var(--sg-teal)]">
            {caughtDexCount} / {uniqueDexCount}
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--sg-bg-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--sg-teal)]"
              style={{ width: `${uniqueDexCount > 0 ? (caughtDexCount / uniqueDexCount) * 100 : 0}%` }}
            />
          </div>
        </div>
      </section>

      {/* Starter Pokémon Picker — collapses once picked; starter lives in Team/Box/Graveyard below */}
      <section className={`pokenav-panel rounded-lg ${showStarterGrid ? 'p-4' : 'px-4 py-2.5'}`}>
        <div className={`flex flex-wrap items-center justify-between gap-2 ${showStarterGrid ? 'mb-3' : ''}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="inline-flex items-center gap-1.5 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
              <Sparkles className="h-3.5 w-3.5" /> Starter Pokémon
            </h2>
            {hasStarter && !showStarterGrid ? (
              (() => {
                const chosenSp = starterRec?.speciesConstant
                  ? resolveSpecies(core, starterRec.speciesConstant)
                  : null;
                return (
                  <span className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sg-text)]">
                    <PokemonSprite src={chosenSp?.sprite} alt={chosenSp?.name ?? 'Starter'} size={20} />
                    <span>{chosenSp?.name ?? 'Chosen'}</span>
                  </span>
                );
              })()
            ) : (
              <span className="text-[11px] text-[var(--sg-muted)]">New Bark Town · Starter</span>
            )}
          </div>
          {hasStarter && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStarterExpanded((v) => !v)}
                className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[10px] font-medium text-[var(--sg-text-secondary)] hover:border-[var(--sg-amber)] hover:text-[var(--sg-amber-bright)]"
              >
                {showStarterGrid ? (
                  <>
                    <ChevronUp className="h-3 w-3" /> Hide
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" /> Change
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearEncounter(STARTER_ENCOUNTER_KEY);
                  setStarterExpanded(false);
                }}
                className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[10px] font-medium text-[var(--sg-muted)] hover:border-[var(--sg-danger)] hover:text-[var(--sg-danger)]"
              >
                <RotateCcw className="h-3 w-3" /> Reset starter
              </button>
            </div>
          )}
        </div>

        {showStarterGrid && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {STARTER_SPECIES.map((st) => {
              const sp = resolveSpecies(core, st.constant);
              const selected =
                starterRec?.status === 'caught' && starterRec.speciesConstant === st.constant;
              return (
                <button
                  key={st.constant}
                  type="button"
                  onClick={() => {
                    const changed = starterRec?.speciesConstant !== st.constant;
                    setEncounter(STARTER_ENCOUNTER_KEY, {
                      status: 'caught',
                      speciesConstant: st.constant,
                      lifeStatus: starterRec?.lifeStatus ?? 'alive',
                      ...(changed ? { evolutionHistory: undefined } : {}),
                    });
                    setStarterExpanded(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-lg border-2 px-3 py-2 text-left transition-all ${
                    selected
                      ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] shadow-sm'
                      : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] hover:border-[var(--sg-border-strong)] hover:bg-[var(--sg-surface-hover)]'
                  }`}
                >
                  <PokemonSprite src={sp?.sprite} alt={st.name} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-[var(--sg-text)]">{st.name}</span>
                      {selected && (
                        <span className="shrink-0 rounded bg-[var(--sg-amber)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#09161b]">
                          Chosen
                        </span>
                      )}
                    </div>
                    <div className="mt-1">
                      <TypeBadge type={st.type} compact />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Gym Badges & Auto-Calculated Level Caps */}
      <section className="pokenav-panel rounded-lg p-4">
        <h2 className="mb-3 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
          Gym Badges &amp; Level Caps ({difficulty})
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {core.gymCaps.badges.map((badge) => {
            const earned = activeRun.badgesEarned.includes(badge.slot);
            const cap = difficulty === 'Hard' ? badge.hardAce : badge.normalAce;
            return (
              <button
                key={badge.slot}
                type="button"
                onClick={() => toggleBadge(badge.slot)}
                className={`flex flex-col items-center rounded-md border px-2 py-2.5 text-center transition-colors ${
                  earned
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]'
                    : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] hover:border-[var(--sg-border-strong)]'
                }`}
              >
                <Award
                  className={`h-5 w-5 ${
                    earned ? 'text-[var(--sg-amber-bright)]' : 'text-[var(--sg-muted)]/60'
                  }`}
                />
                <span className="mt-1 font-pixel text-[10px] text-[var(--sg-text)]">
                  B{badge.slot}
                </span>
                <span className="truncate w-full text-[10px] text-[var(--sg-muted)]">
                  {badge.label}
                </span>
                <span className="mt-1 rounded bg-[var(--sg-surface)] px-1.5 py-0.5 font-mono-data text-[10px] font-bold text-[var(--sg-amber-bright)]">
                  Lv {cap}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Alive / Boxed / Dead — Drag-and-drop auto-sized, auto-sorted PC-box tiles */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[10px] text-[var(--sg-muted)]">
          <span>Drag tiles between Team, Boxed &amp; Graveyard · Click any tile to edit stats &amp; moves</span>
          <span>Auto-sorted by playthrough order</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {(
            [
              {
                id: 'alive' as MonLifeStatus,
                title: 'Team (Alive)',
                icon: Heart,
                accent: 'text-[var(--sg-success)]',
                ring: 'border-[var(--sg-success)] bg-[var(--sg-success-soft)]/60',
                list: alive,
              },
              {
                id: 'boxed' as MonLifeStatus,
                title: 'Boxed',
                icon: Box,
                accent: 'text-[var(--sg-amber-bright)]',
                ring: 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]/60',
                list: boxed,
              },
              {
                id: 'dead' as MonLifeStatus,
                title: 'Graveyard (Dead)',
                icon: Skull,
                accent: 'text-[var(--sg-danger)]',
                ring: 'border-[var(--sg-danger)] bg-[var(--sg-danger-soft)]/60',
                list: dead,
              },
            ] as const
          ).map((col) => {
            const Icon = col.icon;
            const isOver = dragOverZone === col.id;
            const isDifferentDrag =
              Boolean(draggingKey) &&
              (monByKey.get(draggingKey!)?.rec.lifeStatus ?? 'alive') !== col.id;

            return (
              <div
                key={col.id}
                data-drop-zone={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverZone !== col.id) setDragOverZone(col.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDragOverZone((prev) => (prev === col.id ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedKey = e.dataTransfer.getData('text/plain') || draggingKey;
                  setDragOverZone(null);
                  setDraggingKey(null);
                  if (!droppedKey) return;
                  const entry = monByKey.get(droppedKey);
                  if (!entry) return;
                  const prevZone = entry.rec.lifeStatus ?? 'alive';
                  if (prevZone === col.id) return;
                  setEncounter(droppedKey, { lifeStatus: col.id });
                  const sp = entry.rec.speciesConstant
                    ? resolveSpecies(core, entry.rec.speciesConstant)
                    : null;
                  const displayName = entry.rec.nickname || sp?.name || entry.label;
                  setBanner({
                    kind: 'ok',
                    text: `Moved ${displayName} to ${col.title}.`,
                  });
                }}
                className={`pokenav-panel flex min-h-[176px] flex-col rounded-lg border-2 p-3.5 transition-all ${
                  isOver
                    ? `${col.ring} shadow-md`
                    : isDifferentDrag
                      ? 'border-dashed border-[var(--sg-border-strong)]'
                      : 'border-transparent'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2
                    className={`inline-flex items-center gap-1.5 font-pixel text-[11px] uppercase tracking-wider ${col.accent}`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {col.title} ({col.list.length})
                  </h2>
                  {isOver && (
                    <span className={`text-[10px] font-bold uppercase ${col.accent}`}>
                      Drop here
                    </span>
                  )}
                </div>

                {col.list.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]/50 px-3 py-6 text-center">
                    <div className="text-[11px] font-semibold text-[var(--sg-muted)]">
                      {isOver ? `Drop to move into ${col.title}` : 'None yet'}
                    </div>
                    {!isOver && (
                      <div className="mt-1 text-[10px] text-[var(--sg-muted)]/80">
                        {col.id === 'alive'
                          ? 'Pick a starter or drag a tile here.'
                          : 'Drag a Pokémon tile here.'}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(98px,1fr))] gap-2">
                    {col.list.map(({ mapKey, label, rec }) => {
                      const sp = rec.speciesConstant
                        ? resolveSpecies(core, rec.speciesConstant)
                        : null;
                      const displayName = rec.nickname || sp?.name || 'Unknown';
                      const primaryType = sp?.types[0] ? normalizeTypeKey(sp.types[0]) : 'none';
                      const secondaryType = sp?.types[1] ? normalizeTypeKey(sp.types[1]) : null;
                      const primaryColor = (TYPE_COLORS[primaryType] ?? TYPE_COLORS.none!).bg;
                      const secondaryColor = secondaryType
                        ? (TYPE_COLORS[secondaryType] ?? TYPE_COLORS.none!).bg
                        : primaryColor;
                      const prevEvoConst =
                        rec.evolutionHistory && rec.evolutionHistory.length > 0
                          ? rec.evolutionHistory[rec.evolutionHistory.length - 1]
                          : null;
                      const prevEvoSp = prevEvoConst ? resolveSpecies(core, prevEvoConst) : null;
                      const isDragging = draggingKey === mapKey;

                      return (
                        <div
                          key={mapKey}
                          role="button"
                          tabIndex={0}
                          draggable
                          data-mon-tile={mapKey}
                          onDragStart={(e) => {
                            setDraggingKey(mapKey);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', mapKey);
                          }}
                          onDragEnd={() => {
                            setDraggingKey(null);
                            setDragOverZone(null);
                          }}
                          onClick={() => setSelectedMonKey(mapKey)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedMonKey(mapKey);
                            }
                          }}
                          title={`${displayName}${sp && rec.nickname ? ` (${sp.name})` : ''} · ${label}${rec.level ? ` · Lv ${rec.level}` : ''} — Drag to move, click to edit`}
                          className={`group relative flex cursor-grab flex-col items-center overflow-hidden rounded-lg border bg-[var(--sg-bg-subtle)] px-2 pb-2 pt-2.5 text-center transition-all active:cursor-grabbing ${
                            isDragging
                              ? 'scale-95 border-[var(--sg-amber)] opacity-45'
                              : col.id === 'dead'
                                ? 'border-[var(--sg-border)] opacity-80 hover:border-[var(--sg-danger)]/70 hover:opacity-100'
                                : 'border-[var(--sg-border)] hover:-translate-y-0.5 hover:border-[var(--sg-amber)]/80 hover:bg-[var(--sg-surface-hover)] hover:shadow-sm'
                          }`}
                        >
                          {prevEvoConst && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const prevName =
                                  prevEvoSp?.name ??
                                  prettifyConstant(prevEvoConst, 'SPECIES_');
                                undoEvolveEncounter(mapKey);
                                setBanner({
                                  kind: 'ok',
                                  text: `Reverted evolution back to ${prevName}.`,
                                });
                              }}
                              title={`Undo evolution → ${prevEvoSp?.name ?? prettifyConstant(prevEvoConst, 'SPECIES_')}`}
                              aria-label={`Undo evolution for ${displayName}`}
                              className="absolute right-1 top-1 z-10 inline-flex h-5 w-5 items-center justify-center rounded border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)] shadow-sm transition-transform hover:scale-110 hover:border-[var(--sg-amber)]"
                            >
                              <Undo2 className="h-3 w-3" />
                            </button>
                          )}

                          {rec.level !== undefined && (
                            <span className="absolute left-1 top-1 rounded bg-[var(--sg-surface)]/90 px-1 py-px font-mono-data text-[8px] font-bold text-[var(--sg-muted)]">
                              L{rec.level}
                            </span>
                          )}

                          <PokemonSprite
                            src={sp?.sprite}
                            alt={sp?.name ?? label}
                            size={48}
                            className={
                              col.id === 'dead'
                                ? 'grayscale transition-all group-hover:grayscale-0'
                                : ''
                            }
                          />

                          <span className="mt-1 w-full truncate text-[11px] font-bold leading-tight text-[var(--sg-text)]">
                            {displayName}
                          </span>
                          <span className="mt-0.5 w-full truncate text-[9px] text-[var(--sg-muted)]">
                            {rec.nature ? rec.nature : label}
                          </span>

                          {/* Subtle bottom type stripe */}
                          <span
                            className="absolute inset-x-0 bottom-0 h-[3px]"
                            style={{
                              background: `linear-gradient(90deg, ${primaryColor} 50%, ${secondaryColor} 50%)`,
                            }}
                            aria-hidden="true"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {selectedMon && (
        <NuzlockeMonEditorModal
          core={core}
          mapKey={selectedMon.mapKey}
          label={selectedMon.label}
          regionId={selectedMon.regionId}
          isWild={selectedMon.isWild}
          rec={selectedMon.rec}
          defaultLevel={Math.max(1, Math.min(100, levelCap.level))}
          onClose={() => setSelectedMonKey(null)}
          onNotify={setBanner}
        />
      )}

      {/* Encounter Log — Audited canonical playthrough order (all 132 wild + 17 starter/gift/trade slots) */}
      <section className="pokenav-panel rounded-lg p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
              Encounter Log ({encounterRows.length} / {NUZLOCKE_ENCOUNTER_LOG_ORDER.length})
            </h2>
            <p className="mt-0.5 text-[10px] text-[var(--sg-muted)]">
              Playthrough order · starter, wild, gifts &amp; trades
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {(['all', 'caught', 'missed', 'skipped', 'pending'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLogFilter(f)}
                className={`rounded border px-2.5 py-1 text-[10px] font-semibold capitalize ${
                  logFilter === f
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                    : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[520px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[var(--sg-surface)]">
              <tr className="border-b border-[var(--sg-border)] text-[10px] uppercase text-[var(--sg-muted)]">
                <th className="py-1.5 pr-2 w-10">#</th>
                <th className="py-1.5 pr-3">Area</th>
                <th className="py-1.5 pr-3">Type</th>
                <th className="py-1.5 pr-3">Status</th>
                <th className="py-1.5 pr-3">Species / Nickname</th>
                <th className="py-1.5 text-right">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sg-border)]/60">
              {encounterRows.map(({ order, slot, rec, status }) => {
                const sp = rec?.speciesConstant ? resolveSpecies(core, rec.speciesConstant) : null;
                return (
                  <tr key={slot.key} className="hover:bg-[var(--sg-surface-hover)]/40">
                    <td className="py-1.5 pr-2 font-mono-data text-[10px] text-[var(--sg-muted)]">
                      {order}
                    </td>
                    <td className="py-1.5 pr-3 font-medium text-[var(--sg-text)]">
                      {slot.label}
                    </td>
                    <td className="py-1.5 pr-3">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          slot.kind === 'starter'
                            ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                            : slot.kind === 'gift'
                              ? 'bg-[var(--sg-teal-soft)] text-[var(--sg-teal)]'
                              : slot.kind === 'trade'
                                ? 'bg-[var(--sg-info-soft)] text-[var(--sg-info)]'
                                : 'bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)]'
                        }`}
                      >
                        {slot.kind}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3">
                      <span className="inline-flex items-center gap-1.5 capitalize text-[var(--sg-text-secondary)]">
                        <StatusDot status={status} size="xs" />
                        {status}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3">
                      {sp ? (
                        <a
                          href={pokemonHref(sp.slug)}
                          className="inline-flex items-center gap-1.5 text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)] hover:underline"
                        >
                          <PokemonSprite src={sp.sprite} alt={sp.name} size={24} />
                          <span>{rec?.nickname ? `${rec.nickname} (${sp.name})` : sp.name}</span>
                        </a>
                      ) : (
                        <span className="text-[var(--sg-muted)]">—</span>
                      )}
                    </td>
                    <td className="py-1.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        {slot.guideSlug && (
                          <a
                            href={buildHref('guides', null, {
                              doc: slot.guideSlug,
                              section: slot.guideSection,
                            })}
                            className="text-[11px] font-medium text-[var(--sg-amber-bright)] hover:underline"
                          >
                            Guide
                          </a>
                        )}
                        <a
                          href={mapHref(slot.regionId, slot.mapKey ?? null, 'encounters')}
                          className="text-[11px] font-medium text-[var(--sg-teal)] hover:underline"
                        >
                          Map →
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
