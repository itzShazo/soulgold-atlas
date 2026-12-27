/**
 * Display formatters, type/category color & sprite helpers, and slug utilities
 * for Soulgold Atlas.
 */

export const TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  normal: { bg: '#8a8973', text: '#fffdf7', border: '#6c6b58' },
  fighting: { bg: '#b84231', text: '#fffdf7', border: '#8f2e20' },
  flying: { bg: '#708cd9', text: '#fffdf7', border: '#506ab5' },
  poison: { bg: '#95499d', text: '#fffdf7', border: '#6f3276' },
  ground: { bg: '#c9a14e', text: '#1d180a', border: '#9b7931' },
  rock: { bg: '#a69148', text: '#fffdf7', border: '#7e6d30' },
  bug: { bg: '#869e25', text: '#fffdf7', border: '#647815' },
  ghost: { bg: '#655188', text: '#fffdf7', border: '#483963' },
  steel: { bg: '#7f8ea3', text: '#0d151d', border: '#5b687b' },
  fire: { bg: '#d9692b', text: '#fffdf7', border: '#a84b17' },
  water: { bg: '#3e84cf', text: '#fffdf7', border: '#2a629f' },
  grass: { bg: '#4f9e48', text: '#fffdf7', border: '#377731' },
  electric: { bg: '#d9ad24', text: '#1e1906', border: '#a68211' },
  psychic: { bg: '#d65380', text: '#fffdf7', border: '#a6365e' },
  ice: { bg: '#58b4b7', text: '#0c2224', border: '#39888b' },
  dragon: { bg: '#5455b8', text: '#fffdf7', border: '#3a3b8e' },
  dark: { bg: '#5c4e43', text: '#fffdf7', border: '#3f342b' },
  fairy: { bg: '#d678a8', text: '#240f1b', border: '#a8517d' },
  stellar: { bg: '#3f9c92', text: '#fffdf7', border: '#276d66' },
  mystery: { bg: '#587d76', text: '#fffdf7', border: '#3b5852' },
  none: { bg: '#50646b', text: '#eef5f3', border: '#39494f' },
};

export function normalizeTypeKey(raw: string): string {
  const clean = raw
    .replace(/^TYPE_/, '')
    .trim()
    .toLowerCase();
  if (clean === 'fight') return 'fighting';
  return clean || 'none';
}

export function formatTypeLabel(raw: string): string {
  const key = normalizeTypeKey(raw);
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function typeSpritePath(raw: string): string {
  const key = normalizeTypeKey(raw);
  // Upstream stores fighting icon as `fight.png`.
  const file = key === 'fighting' ? 'fight' : key;
  return `sprites/types/${file}.png`;
}

export function normalizeCategoryKey(raw: string): 'physical' | 'special' | 'status' | '' {
  const clean = raw.replace(/^DAMAGE_CATEGORY_/, '').trim().toLowerCase();
  if (clean === 'physical' || clean === 'special' || clean === 'status') return clean;
  return '';
}

export function categorySpritePath(raw: string): string | null {
  const key = normalizeCategoryKey(raw);
  return key ? `sprites/categories/${key}.png` : null;
}

export function formatCategoryLabel(raw: string): string {
  const key = normalizeCategoryKey(raw);
  return key ? key.charAt(0).toUpperCase() + key.slice(1) : '—';
}

export function prettifyConstant(raw: string, prefix?: string): string {
  if (!raw) return '';
  let str = raw.trim();
  if (prefix && str.startsWith(prefix)) {
    str = str.slice(prefix.length);
  } else {
    str = str.replace(/^(ABILITY|MOVE|ITEM|SPECIES|EGG_GROUP|POCKET|EVO|TYPE|MAPSEC|MAP)_/, '');
  }
  return str
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatLevelRange(min: number | null, max: number | null): string {
  if (min == null && max == null) return '—';
  if (min != null && max != null && min !== max) return `Lv ${min}–${max}`;
  return `Lv ${min ?? max}`;
}

export function statBarColor(value: number): string {
  if (value >= 130) return '#49b3ad';
  if (value >= 100) return '#58c28d';
  if (value >= 80) return '#e7b14a';
  if (value >= 60) return '#e59247';
  return '#e4746b';
}

export const STAT_LABELS: ReadonlyArray<{ key: 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'; label: string; short: string }> = [
  { key: 'hp', label: 'HP', short: 'HP' },
  { key: 'atk', label: 'Attack', short: 'Atk' },
  { key: 'def', label: 'Defense', short: 'Def' },
  { key: 'spa', label: 'Sp. Atk', short: 'SpA' },
  { key: 'spd', label: 'Sp. Def', short: 'SpD' },
  { key: 'spe', label: 'Speed', short: 'Spe' },
];

export function formatSpread(spread: Record<string, number | undefined> | undefined): string {
  if (!spread) return '';
  const parts: string[] = [];
  for (const s of STAT_LABELS) {
    const val = spread[s.key];
    if (typeof val === 'number' && val > 0) {
      parts.push(`${val} ${s.short}`);
    }
  }
  return parts.join(' / ');
}

export function formatPocket(pocket: string): string {
  return prettifyConstant(pocket, 'POCKET_') || 'Misc';
}

export function formatMethodLabel(method: string): string {
  return method
    .replace(/\s+Mons$/i, '')
    .trim();
}
