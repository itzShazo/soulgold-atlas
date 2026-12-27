/**
 * Multi-profile Nuzlocke run manager + Pokédex / trainer checklists persisted
 * in `localStorage`, with JSON export/import backup and dupes-clause helpers.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  type BadgeCapEntry,
  type Difficulty,
  type GymCapsData,
  type ReverseSpeciesIndexData,
  type SpeciesStats,
} from './types';
import {
  MAX_EV_PER_STAT,
  MAX_EV_TOTAL,
  MAX_IV,
  NATURE_BY_NAME,
  STAT_KEYS,
} from './pokemon-stats';

export type EncounterStatus = 'pending' | 'caught' | 'missed' | 'skipped';
export type MonLifeStatus = 'alive' | 'boxed' | 'dead';

export interface RouteEncounterRecord {
  status: EncounterStatus;
  speciesConstant?: string;
  /** Stack of previous species constants so evolutions can be undone step by step. */
  evolutionHistory?: string[];
  nickname?: string;
  lifeStatus?: MonLifeStatus;
  level?: number;
  ability?: string;
  nature?: string;
  moves?: string[];
  evs?: Partial<SpeciesStats>;
  ivs?: Partial<SpeciesStats>;
  notes?: string;
  updatedAt: string;
}

export interface RunProfile {
  id: string;
  name: string;
  rules: {
    dupesClause: boolean;
  };
  createdAt: string;
  /** Keyed by encounter `map` constant (e.g. MAP_ROUTE29) or regionId fallback */
  encounters: Record<string, RouteEncounterRecord>;
  /** Keyed by `${constant}:${difficulty}` */
  defeatedTrainers: Record<string, boolean>;
  /** Badge slot numbers 1..8 marked earned */
  badgesEarned: number[];
  /** Caught Pokédex species constants (Oak's Dex checklist) */
  caughtSpecies: Record<string, boolean>;
}

export interface NuzlockeStoreState {
  schemaVersion: 1;
  activeRunId: string;
  runs: RunProfile[];
}

const STORAGE_KEY = 'soulgold-atlas:nuzlocke:v1';

function createRun(name: string): RunProfile {
  const id = `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name,
    rules: { dupesClause: true },
    createdAt: new Date().toISOString(),
    encounters: {},
    defeatedTrainers: {},
    badgesEarned: [],
    caughtSpecies: {},
  };
}

function defaultState(): NuzlockeStoreState {
  const first = createRun('Main Run');
  return {
    schemaVersion: 1,
    activeRunId: first.id,
    runs: [first],
  };
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_ENCOUNTER_STATUSES = new Set<EncounterStatus>(['pending', 'caught', 'missed', 'skipped']);
const VALID_LIFE_STATUSES = new Set<MonLifeStatus>(['alive', 'boxed', 'dead']);
const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

function isSafeRecordKey(key: string): boolean {
  return key.length > 0 && key.length <= 160 && !DANGEROUS_KEYS.has(key);
}

function sanitizeBooleanMap(raw: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = Object.create(null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (isSafeRecordKey(k) && v === true) {
      out[k] = true;
    }
  }
  return out;
}

function sanitizeStatMap(
  raw: unknown,
  maxPerStat: number,
  maxTotal?: number
): Partial<SpeciesStats> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const src = raw as Record<string, unknown>;
  const out: Partial<SpeciesStats> = {};
  let running = 0;
  let any = false;
  for (const k of STAT_KEYS) {
    const val = src[k];
    if (typeof val !== 'number' || !Number.isFinite(val)) continue;
    let clean = Math.min(maxPerStat, Math.max(0, Math.round(val)));
    if (maxTotal !== undefined) {
      clean = Math.min(clean, Math.max(0, maxTotal - running));
      running += clean;
    }
    out[k] = clean;
    any = true;
  }
  return any ? out : undefined;
}

function sanitizeEncounters(raw: unknown): Record<string, RouteEncounterRecord> {
  const out: Record<string, RouteEncounterRecord> = Object.create(null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isSafeRecordKey(k) || !v || typeof v !== 'object' || Array.isArray(v)) continue;
    const rec = v as Record<string, unknown>;
    const status =
      typeof rec.status === 'string' && VALID_ENCOUNTER_STATUSES.has(rec.status as EncounterStatus)
        ? (rec.status as EncounterStatus)
        : 'pending';
    const clean: RouteEncounterRecord = {
      status,
      updatedAt:
        typeof rec.updatedAt === 'string' ? rec.updatedAt.slice(0, 64) : new Date().toISOString(),
    };
    if (typeof rec.speciesConstant === 'string' && rec.speciesConstant.length <= 100) {
      clean.speciesConstant = rec.speciesConstant;
    }
    if (Array.isArray(rec.evolutionHistory)) {
      const hist = rec.evolutionHistory
        .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 100)
        .slice(-10);
      if (hist.length > 0) clean.evolutionHistory = hist;
    }
    if (typeof rec.nickname === 'string') {
      clean.nickname = rec.nickname.slice(0, 64);
    }
    if (typeof rec.lifeStatus === 'string' && VALID_LIFE_STATUSES.has(rec.lifeStatus as MonLifeStatus)) {
      clean.lifeStatus = rec.lifeStatus as MonLifeStatus;
    }
    if (typeof rec.level === 'number' && Number.isFinite(rec.level)) {
      clean.level = Math.min(100, Math.max(1, Math.round(rec.level)));
    }
    if (typeof rec.ability === 'string' && rec.ability.length > 0 && rec.ability.length <= 100) {
      clean.ability = rec.ability;
    }
    if (typeof rec.nature === 'string' && NATURE_BY_NAME.has(rec.nature)) {
      clean.nature = rec.nature;
    }
    if (Array.isArray(rec.moves)) {
      const moves = rec.moves
        .slice(0, 4)
        .map((m) => (typeof m === 'string' && m.length <= 100 ? m : ''));
      if (moves.some((m) => m.length > 0)) {
        while (moves.length < 4) moves.push('');
        clean.moves = moves;
      }
    }
    const evs = sanitizeStatMap(rec.evs, MAX_EV_PER_STAT, MAX_EV_TOTAL);
    if (evs) clean.evs = evs;
    const ivs = sanitizeStatMap(rec.ivs, MAX_IV);
    if (ivs) clean.ivs = ivs;
    if (typeof rec.notes === 'string') {
      clean.notes = rec.notes.slice(0, 500);
    }
    out[k] = clean;
  }
  return out;
}

function sanitizeRun(raw: unknown): RunProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<RunProfile>;
  if (typeof r.id !== 'string' || !isSafeRecordKey(r.id) || typeof r.name !== 'string') return null;
  return {
    id: r.id,
    name: r.name.trim().slice(0, 80) || 'Run',
    rules: { dupesClause: r.rules?.dupesClause !== false },
    createdAt: typeof r.createdAt === 'string' ? r.createdAt.slice(0, 64) : new Date().toISOString(),
    encounters: sanitizeEncounters(r.encounters),
    defeatedTrainers: sanitizeBooleanMap(r.defeatedTrainers),
    badgesEarned: Array.isArray(r.badgesEarned)
      ? Array.from(
          new Set(
            r.badgesEarned.filter(
              (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 8
            )
          )
        ).sort((a, b) => a - b)
      : [],
    caughtSpecies: sanitizeBooleanMap(r.caughtSpecies),
  };
}

function loadInitialState(): NuzlockeStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<NuzlockeStoreState>;
    const runs = Array.isArray(parsed.runs)
      ? parsed.runs.map(sanitizeRun).filter((x): x is RunProfile => x !== null)
      : [];
    if (runs.length === 0) return defaultState();
    const activeRunId = runs.some((r) => r.id === parsed.activeRunId)
      ? (parsed.activeRunId as string)
      : runs[0]!.id;
    return { schemaVersion: 1, activeRunId, runs };
  } catch {
    return defaultState();
  }
}

export interface NuzlockeContextValue {
  state: NuzlockeStoreState;
  activeRun: RunProfile;
  switchRun: (id: string) => void;
  createNewRun: (name: string) => RunProfile;
  renameRun: (id: string, name: string) => void;
  resetRun: (id: string) => void;
  deleteRun: (id: string) => void;
  toggleDupesClause: () => void;
  setEncounter: (key: string, patch: Partial<RouteEncounterRecord>) => void;
  evolveEncounter: (key: string, targetConstant: string) => void;
  undoEvolveEncounter: (key: string) => void;
  clearEncounter: (key: string) => void;
  toggleTrainerDefeated: (key: string) => void;
  setTrainerDefeated: (key: string, defeated: boolean) => void;
  toggleBadge: (slot: number) => void;
  toggleSpeciesCaught: (constant: string) => void;
  exportJson: () => string;
  importJson: (jsonText: string) => { ok: true; count: number } | { ok: false; error: string };
  getOwnedEvoGroups: (reverse: ReverseSpeciesIndexData) => Set<string>;
  isDupeSpecies: (constant: string, reverse: ReverseSpeciesIndexData, excludeKey?: string) => boolean;
  getRegionNuzlockeStatus: (encounterMaps: string[]) => EncounterStatus | 'mixed' | 'empty';
}

const NuzlockeContext = createContext<NuzlockeContextValue | null>(null);

export function NuzlockeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<NuzlockeStoreState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const activeRun = useMemo(() => {
    return state.runs.find((r) => r.id === state.activeRunId) ?? state.runs[0]!;
  }, [state]);

  const mutateActive = useCallback((fn: (run: RunProfile) => RunProfile) => {
    setState((prev) => ({
      ...prev,
      runs: prev.runs.map((r) => (r.id === prev.activeRunId ? fn(r) : r)),
    }));
  }, []);

  const switchRun = useCallback((id: string) => {
    setState((prev) => (prev.runs.some((r) => r.id === id) ? { ...prev, activeRunId: id } : prev));
  }, []);

  const createNewRun = useCallback((name: string) => {
    const run = createRun(name.trim() || `Run ${Date.now().toString().slice(-3)}`);
    setState((prev) => ({
      ...prev,
      activeRunId: run.id,
      runs: [...prev.runs, run],
    }));
    return run;
  }, []);

  const renameRun = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      runs: prev.runs.map((r) => (r.id === id ? { ...r, name: clean } : r)),
    }));
  }, []);

  const resetRun = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      runs: prev.runs.map((r) =>
        r.id === id
          ? {
              ...r,
              encounters: {},
              defeatedTrainers: {},
              badgesEarned: [],
              caughtSpecies: {},
            }
          : r
      ),
    }));
  }, []);

  const deleteRun = useCallback((id: string) => {
    setState((prev) => {
      if (prev.runs.length <= 1) return prev;
      const runs = prev.runs.filter((r) => r.id !== id);
      const activeRunId = prev.activeRunId === id ? runs[0]!.id : prev.activeRunId;
      return { ...prev, activeRunId, runs };
    });
  }, []);

  const toggleDupesClause = useCallback(() => {
    mutateActive((run) => ({
      ...run,
      rules: { ...run.rules, dupesClause: !run.rules.dupesClause },
    }));
  }, [mutateActive]);

  const setEncounter = useCallback(
    (key: string, patch: Partial<RouteEncounterRecord>) => {
      mutateActive((run) => {
        const prevRec = run.encounters[key];
        const nextRec: RouteEncounterRecord = {
          status: patch.status ?? prevRec?.status ?? 'pending',
          speciesConstant: 'speciesConstant' in patch ? patch.speciesConstant : prevRec?.speciesConstant,
          evolutionHistory: 'evolutionHistory' in patch ? patch.evolutionHistory : prevRec?.evolutionHistory,
          nickname: 'nickname' in patch ? patch.nickname : prevRec?.nickname,
          lifeStatus:
            'lifeStatus' in patch
              ? patch.lifeStatus
              : prevRec?.lifeStatus ?? (patch.status === 'caught' ? 'alive' : undefined),
          level: 'level' in patch ? patch.level : prevRec?.level,
          ability: 'ability' in patch ? patch.ability : prevRec?.ability,
          nature: 'nature' in patch ? patch.nature : prevRec?.nature,
          moves: 'moves' in patch ? patch.moves : prevRec?.moves,
          evs: 'evs' in patch ? patch.evs : prevRec?.evs,
          ivs: 'ivs' in patch ? patch.ivs : prevRec?.ivs,
          notes: 'notes' in patch ? patch.notes : prevRec?.notes,
          updatedAt: new Date().toISOString(),
        };
        const caughtSpecies = { ...run.caughtSpecies };
        if (nextRec.status === 'caught' && nextRec.speciesConstant) {
          caughtSpecies[nextRec.speciesConstant] = true;
        }
        return {
          ...run,
          encounters: { ...run.encounters, [key]: nextRec },
          caughtSpecies,
        };
      });
    },
    [mutateActive]
  );

  const evolveEncounter = useCallback(
    (key: string, targetConstant: string) => {
      mutateActive((run) => {
        const prevRec = run.encounters[key];
        if (!prevRec || prevRec.status !== 'caught' || !prevRec.speciesConstant) return run;
        if (prevRec.speciesConstant === targetConstant) return run;
        const evolutionHistory = [...(prevRec.evolutionHistory ?? []), prevRec.speciesConstant].slice(-10);
        const nextRec: RouteEncounterRecord = {
          ...prevRec,
          speciesConstant: targetConstant,
          evolutionHistory,
          updatedAt: new Date().toISOString(),
        };
        const caughtSpecies = { ...run.caughtSpecies, [targetConstant]: true };
        return {
          ...run,
          encounters: { ...run.encounters, [key]: nextRec },
          caughtSpecies,
        };
      });
    },
    [mutateActive]
  );

  const undoEvolveEncounter = useCallback(
    (key: string) => {
      mutateActive((run) => {
        const prevRec = run.encounters[key];
        if (!prevRec || !prevRec.evolutionHistory || prevRec.evolutionHistory.length === 0) return run;
        const nextHistory = prevRec.evolutionHistory.slice(0, -1);
        const previousSpecies = prevRec.evolutionHistory[prevRec.evolutionHistory.length - 1]!;
        const nextRec: RouteEncounterRecord = {
          ...prevRec,
          speciesConstant: previousSpecies,
          evolutionHistory: nextHistory.length > 0 ? nextHistory : undefined,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...run,
          encounters: { ...run.encounters, [key]: nextRec },
        };
      });
    },
    [mutateActive]
  );

  const clearEncounter = useCallback(
    (key: string) => {
      mutateActive((run) => {
        const next = { ...run.encounters };
        delete next[key];
        return { ...run, encounters: next };
      });
    },
    [mutateActive]
  );

  const toggleTrainerDefeated = useCallback(
    (key: string) => {
      mutateActive((run) => {
        const next = { ...run.defeatedTrainers };
        if (next[key]) delete next[key];
        else next[key] = true;
        return { ...run, defeatedTrainers: next };
      });
    },
    [mutateActive]
  );

  const setTrainerDefeated = useCallback(
    (key: string, defeated: boolean) => {
      mutateActive((run) => {
        const next = { ...run.defeatedTrainers };
        if (defeated) next[key] = true;
        else delete next[key];
        return { ...run, defeatedTrainers: next };
      });
    },
    [mutateActive]
  );

  const toggleBadge = useCallback(
    (slot: number) => {
      mutateActive((run) => {
        const has = run.badgesEarned.includes(slot);
        const badgesEarned = has
          ? run.badgesEarned.filter((s) => s !== slot)
          : [...run.badgesEarned, slot].sort((a, b) => a - b);
        return { ...run, badgesEarned };
      });
    },
    [mutateActive]
  );

  const toggleSpeciesCaught = useCallback(
    (constant: string) => {
      mutateActive((run) => {
        const next = { ...run.caughtSpecies };
        if (next[constant]) delete next[constant];
        else next[constant] = true;
        return { ...run, caughtSpecies: next };
      });
    },
    [mutateActive]
  );

  const exportJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'soulgold-atlas',
        exportedAt: new Date().toISOString(),
        ...state,
      },
      null,
      2
    );
  }, [state]);

  const importJson = useCallback((jsonText: string) => {
    try {
      if (typeof jsonText !== 'string' || jsonText.length > MAX_IMPORT_BYTES) {
        return { ok: false as const, error: 'Backup file exceeds the 2 MB safety limit.' };
      }
      const parsed = JSON.parse(jsonText) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false as const, error: 'Invalid backup JSON format.' };
      }
      const obj = parsed as Partial<NuzlockeStoreState>;
      const runs = Array.isArray(obj.runs)
        ? obj.runs.slice(0, 50).map(sanitizeRun).filter((x): x is RunProfile => x !== null)
        : [];
      if (runs.length === 0) {
        return { ok: false as const, error: 'No valid run profiles found in backup JSON.' };
      }
      const activeRunId = runs.some((r) => r.id === obj.activeRunId)
        ? (obj.activeRunId as string)
        : runs[0]!.id;
      setState({ schemaVersion: 1, activeRunId, runs });
      return { ok: true as const, count: runs.length };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Invalid JSON backup.',
      };
    }
  }, []);

  const getOwnedEvoGroups = useCallback(
    (reverse: ReverseSpeciesIndexData) => {
      const set = new Set<string>();
      for (const rec of Object.values(activeRun.encounters)) {
        if (rec.status === 'caught' && rec.speciesConstant) {
          const entry = reverse.species[rec.speciesConstant] ?? reverse.species[reverse.aliases[rec.speciesConstant] ?? ''];
          if (entry?.evoGroupId) set.add(entry.evoGroupId);
        }
      }
      return set;
    },
    [activeRun.encounters]
  );

  const isDupeSpecies = useCallback(
    (constant: string, reverse: ReverseSpeciesIndexData, excludeKey?: string) => {
      if (!activeRun.rules.dupesClause) return false;
      const targetEntry = reverse.species[constant] ?? reverse.species[reverse.aliases[constant] ?? ''];
      if (!targetEntry) return false;
      for (const [k, rec] of Object.entries(activeRun.encounters)) {
        if (excludeKey && k === excludeKey) continue;
        if (rec.status !== 'caught' || !rec.speciesConstant) continue;
        const ownedEntry =
          reverse.species[rec.speciesConstant] ?? reverse.species[reverse.aliases[rec.speciesConstant] ?? ''];
        if (ownedEntry && ownedEntry.evoGroupId === targetEntry.evoGroupId) {
          return true;
        }
      }
      return false;
    },
    [activeRun.encounters, activeRun.rules.dupesClause]
  );

  const getRegionNuzlockeStatus = useCallback(
    (encounterMaps: string[]): EncounterStatus | 'mixed' | 'empty' => {
      if (encounterMaps.length === 0) return 'empty';
      const statuses = new Set<EncounterStatus>();
      for (const m of encounterMaps) {
        statuses.add(activeRun.encounters[m]?.status ?? 'pending');
      }
      if (statuses.size === 1) return Array.from(statuses)[0]!;
      return 'mixed';
    },
    [activeRun.encounters]
  );

  return (
    <NuzlockeContext.Provider
      value={{
        state,
        activeRun,
        switchRun,
        createNewRun,
        renameRun,
        resetRun,
        deleteRun,
        toggleDupesClause,
        setEncounter,
        evolveEncounter,
        undoEvolveEncounter,
        clearEncounter,
        toggleTrainerDefeated,
        setTrainerDefeated,
        toggleBadge,
        toggleSpeciesCaught,
        exportJson,
        importJson,
        getOwnedEvoGroups,
        isDupeSpecies,
        getRegionNuzlockeStatus,
      }}
    >
      {children}
    </NuzlockeContext.Provider>
  );
}

export function useNuzlocke(): NuzlockeContextValue {
  const ctx = useContext(NuzlockeContext);
  if (!ctx) throw new Error('useNuzlocke must be used inside NuzlockeProvider');
  return ctx;
}

/** Auto-compute the active Gym / progression level cap for the current run & difficulty. */
export function computeActiveLevelCap(
  gymCaps: GymCapsData,
  run: RunProfile,
  difficulty: Difficulty
): { label: string; level: number; slot?: number; isPostBadge: boolean; badge?: BadgeCapEntry } {
  const nextBadge = gymCaps.badges.find((b) => !run.badgesEarned.includes(b.slot));
  if (nextBadge) {
    return {
      label: nextBadge.kind === 'fixed' ? nextBadge.label : `Badge ${nextBadge.slot}`,
      level: difficulty === 'Hard' ? nextBadge.hardAce : nextBadge.normalAce,
      slot: nextBadge.slot,
      isPostBadge: false,
      badge: nextBadge,
    };
  }
  const nextPost = gymCaps.postBadge.find(
    (p) => !run.defeatedTrainers[`${p.constant}:${difficulty}`]
  );
  if (nextPost) {
    return {
      label: nextPost.label,
      level: difficulty === 'Hard' ? nextPost.hardAce : nextPost.normalAce,
      isPostBadge: true,
    };
  }
  const last = gymCaps.postBadge[gymCaps.postBadge.length - 1];
  return {
    label: last ? `${last.label} (Done)` : 'All Clear',
    level: last ? (difficulty === 'Hard' ? last.hardAce : last.normalAce) : 100,
    isPostBadge: true,
  };
}
