/**
 * Standard Gen 3+ Pokémon nature definitions, EV/IV limits, and live stat
 * calculation helpers for the Nuzlocke interactive stat editor.
 */

import { type SpeciesStats } from './types';

export type StatKey = keyof SpeciesStats;

export interface NatureDef {
  name: string;
  plus: StatKey | null;
  minus: StatKey | null;
}

export const STAT_KEYS: ReadonlyArray<StatKey> = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

export const MAX_EV_PER_STAT = 252;
export const MAX_EV_TOTAL = 510;
export const MAX_IV = 31;

export const NATURES: ReadonlyArray<NatureDef> = [
  { name: 'Hardy', plus: null, minus: null },
  { name: 'Lonely', plus: 'atk', minus: 'def' },
  { name: 'Brave', plus: 'atk', minus: 'spe' },
  { name: 'Adamant', plus: 'atk', minus: 'spa' },
  { name: 'Naughty', plus: 'atk', minus: 'spd' },
  { name: 'Bold', plus: 'def', minus: 'atk' },
  { name: 'Docile', plus: null, minus: null },
  { name: 'Relaxed', plus: 'def', minus: 'spe' },
  { name: 'Impish', plus: 'def', minus: 'spa' },
  { name: 'Lax', plus: 'def', minus: 'spd' },
  { name: 'Timid', plus: 'spe', minus: 'atk' },
  { name: 'Hasty', plus: 'spe', minus: 'def' },
  { name: 'Serious', plus: null, minus: null },
  { name: 'Jolly', plus: 'spe', minus: 'spa' },
  { name: 'Naive', plus: 'spe', minus: 'spd' },
  { name: 'Modest', plus: 'spa', minus: 'atk' },
  { name: 'Mild', plus: 'spa', minus: 'def' },
  { name: 'Quiet', plus: 'spa', minus: 'spe' },
  { name: 'Bashful', plus: null, minus: null },
  { name: 'Rash', plus: 'spa', minus: 'spd' },
  { name: 'Calm', plus: 'spd', minus: 'atk' },
  { name: 'Gentle', plus: 'spd', minus: 'def' },
  { name: 'Sassy', plus: 'spd', minus: 'spe' },
  { name: 'Careful', plus: 'spd', minus: 'spa' },
  { name: 'Quirky', plus: null, minus: null },
];

export const NATURE_BY_NAME: ReadonlyMap<string, NatureDef> = new Map(
  NATURES.map((n) => [n.name, n])
);

const SHORT_LABEL: Record<StatKey, string> = {
  hp: 'HP',
  atk: 'Atk',
  def: 'Def',
  spa: 'SpA',
  spd: 'SpD',
  spe: 'Spe',
};

export function formatNatureOption(nature: NatureDef): string {
  if (!nature.plus || !nature.minus) return `${nature.name} (Neutral)`;
  return `${nature.name} (+${SHORT_LABEL[nature.plus]}, -${SHORT_LABEL[nature.minus]})`;
}

export function getNatureMultiplier(natureName: string | undefined, stat: StatKey): 0.9 | 1 | 1.1 {
  if (!natureName || stat === 'hp') return 1;
  const def = NATURE_BY_NAME.get(natureName);
  if (!def || !def.plus || !def.minus) return 1;
  if (def.plus === stat) return 1.1;
  if (def.minus === stat) return 0.9;
  return 1;
}

export function defaultEvs(): SpeciesStats {
  return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

export function defaultIvs(): SpeciesStats {
  return { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
}

export function resolveEvs(raw?: Partial<SpeciesStats>): SpeciesStats {
  const out = defaultEvs();
  if (!raw) return out;
  for (const k of STAT_KEYS) {
    const v = raw[k];
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = Math.min(MAX_EV_PER_STAT, Math.max(0, Math.round(v)));
    }
  }
  return out;
}

export function resolveIvs(raw?: Partial<SpeciesStats>): SpeciesStats {
  const out = defaultIvs();
  if (!raw) return out;
  for (const k of STAT_KEYS) {
    const v = raw[k];
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = Math.min(MAX_IV, Math.max(0, Math.round(v)));
    }
  }
  return out;
}

export function totalEvs(evs: SpeciesStats): number {
  return evs.hp + evs.atk + evs.def + evs.spa + evs.spd + evs.spe;
}

/** Clamp a single EV value so it stays in [0, 252] and total EVs never exceed 510. */
export function clampEvForBudget(evs: SpeciesStats, key: StatKey, desired: number): number {
  const otherTotal = totalEvs(evs) - evs[key];
  const remaining = Math.max(0, MAX_EV_TOTAL - otherTotal);
  const cap = Math.min(MAX_EV_PER_STAT, remaining);
  if (!Number.isFinite(desired)) return 0;
  return Math.min(cap, Math.max(0, Math.round(desired)));
}

export function calculateStat(
  key: StatKey,
  base: number,
  iv: number,
  ev: number,
  level: number,
  natureName?: string,
  speciesConstant?: string
): number {
  const lv = Math.min(100, Math.max(1, Math.round(level)));
  const clampedIv = Math.min(MAX_IV, Math.max(0, Math.round(iv)));
  const clampedEv = Math.min(MAX_EV_PER_STAT, Math.max(0, Math.round(ev)));

  if (key === 'hp') {
    if (speciesConstant === 'SPECIES_SHEDINJA') return 1;
    return Math.floor(((2 * base + clampedIv + Math.floor(clampedEv / 4)) * lv) / 100) + lv + 10;
  }

  const raw = Math.floor(((2 * base + clampedIv + Math.floor(clampedEv / 4)) * lv) / 100) + 5;
  return Math.floor(raw * getNatureMultiplier(natureName, key));
}

export function calculateAllStats(
  baseStats: SpeciesStats,
  ivs: SpeciesStats,
  evs: SpeciesStats,
  level: number,
  natureName?: string,
  speciesConstant?: string
): SpeciesStats {
  return {
    hp: calculateStat('hp', baseStats.hp, ivs.hp, evs.hp, level, natureName, speciesConstant),
    atk: calculateStat('atk', baseStats.atk, ivs.atk, evs.atk, level, natureName, speciesConstant),
    def: calculateStat('def', baseStats.def, ivs.def, evs.def, level, natureName, speciesConstant),
    spa: calculateStat('spa', baseStats.spa, ivs.spa, evs.spa, level, natureName, speciesConstant),
    spd: calculateStat('spd', baseStats.spd, ivs.spd, evs.spd, level, natureName, speciesConstant),
    spe: calculateStat('spe', baseStats.spe, ivs.spe, evs.spe, level, natureName, speciesConstant),
  };
}
