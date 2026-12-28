/**
 * Internal Atlas auto-linker for Guides markdown content.
 * Matches Pokémon, items, map regions, notable multi-word moves/abilities,
 * and Atlas tabs inside plain guide prose without touching existing links or code.
 */

import { type AtlasCoreData } from './data';
import { slugify } from './format';

export type GuideEntityMatch =
  | { kind: 'pokemon'; slug: string; name: string; sprite?: string | null }
  | { kind: 'item'; constant: string; slug: string; name: string; icon?: string | null }
  | { kind: 'map'; regionId: string; name: string }
  | { kind: 'move'; constant: string; slug: string; name: string }
  | { kind: 'ability'; constant: string; slug: string; name: string }
  | { kind: 'guide'; docSlug: string; name: string }
  | { kind: 'tab'; page: 'frontier' | 'items' | 'moves' | 'abilities' | 'machines' | 'pokedex' | 'trainers'; name: string };

export interface GuideTextSegment {
  text: string;
  entity?: GuideEntityMatch;
}

export interface GuideTocItem {
  id: string;
  level: 2 | 3;
  text: string;
}

interface CompiledGuideLinker {
  regex: RegExp;
  lookup: Map<string, GuideEntityMatch>;
}

const AMBIGUOUS_ITEM_WORDS = new Set([
  'ball',
  'pass',
  'ring',
  'star',
  'gold',
  'silver',
  'hard',
  'soft',
  'item',
  'root',
  'dust',
  'bell',
  'herb',
  'mail',
  'seed',
  'lens',
  'coat',
  'claw',
  'rock',
  'band',
  'belt',
  'scarf',
  'vest',
  'mask',
  'card',
  'coin',
  'coins',
  'bone',
  'orb',
  'gem',
  'fang',
  'wing',
  'berry',
  'berry',
  'stone',
  'plate',
  'drive',
  'memory',
  'candy',
  'powder',
  'scale',
  'pearl',
  'nugget',
  'normal',
  'water',
  'fire',
  'grass',
  'dark',
  'light',
  'fairy',
  'steel',
  'ice',
  'rock',
  'ghost',
]);

const AMBIGUOUS_SPECIES_WORDS = new Set([
  'mew', // allow Mew explicitly via alias case so "mews" doesn't collide; handled via word boundary cleanly
]);

const SPECIAL_SPECIES_ALIASES: ReadonlyArray<[phrase: string, slug: string]> = [
  ['original color magerna', 'magearna-original'],
  ['original color magearna', 'magearna-original'],
  ['ash-greninja', 'greninja-ash'],
  ['eternal floette', 'floette-eternal'],
  ['paldean wooper', 'wooper-paldea'],
  ['hisuian zorua', 'zorua-hisui'],
  ['h-zorua', 'zorua-hisui'],
  ['hisui-voltorb', 'voltorb-hisui'],
  ['hisuian voltorb', 'voltorb-hisui'],
  ['galarian slowpoke', 'slowpoke-galar'],
  ['g-slowpoke', 'slowpoke-galar'],
  ['alolan rattata', 'rattata-alola'],
  ['galarian zigzagoon', 'zigzagoon-galar'],
  ['oricorio-sensu', 'oricorio-sensu'],
  ['male meowstic', 'meowstic-m'],
  ['female meowstic', 'meowstic-f'],
  ['own tempo rockruff', 'rockruff-own-tempo'],
  ["let's go eevee", 'eevee-starter'],
  ['galarian articuno', 'articuno-galar'],
  ['galarian zapdos', 'zapdos-galar'],
  ['galarian moltres', 'moltres-galar'],
  ['regular slowpoke', 'slowpoke'],
  ['mew', 'mew'],
];

const SPECIAL_REGION_ALIASES: ReadonlyArray<[phrase: string, regionId: string]> = [
  ['olivine lighthouse', 'MAPSEC_OLIVINE_LIGHTHOUSE'],
  ['goldenrod dept store', 'MAPSEC_GOLDENROD_CITY'],
  ['goldenrod dept. store', 'MAPSEC_GOLDENROD_CITY'],
  ['goldenrod casino', 'MAPSEC_GOLDENROD_CITY'],
  ['goldenrod shore', 'MAPSEC_GOLDENROD_SHORE'],
  ['ecruteak pokémon center', 'MAPSEC_ECRUTEAK_CITY'],
  ['ecruteak pokemon center', 'MAPSEC_ECRUTEAK_CITY'],
  ['route 39-route 49 gatehouse', 'MAPSEC_ROUTE_39'],
  ['dragon den shrine', 'MAPSEC_BLACKTHORN_CITY'],
  ["dragon's den", 'MAPSEC_BLACKTHORN_CITY'],
  ['vajra desert', 'MAPSEC_VAJRA_DESERT_EAST'],
  ['nameless dungeon', 'OFFMAP_NAMELESS_CAVE'],
  ['faraway island', 'OFFMAP_FARAWAY_ISLAND'],
  ['kitakami border', 'MAPSEC_KITAKAMI_BORDER'],
  ['kitakami mountain', 'MAPSEC_KITAKAMI_MOUNTAIN'],
  ['kitakami village', 'MAPSEC_KITAKAMI_VILLAGE'],
  ['kitakami', 'MAPSEC_KITAKAMI_VILLAGE'],
  ['mt mortar', 'MAPSEC_MT_MORTAR'],
  ['mt. mortar', 'MAPSEC_MT_MORTAR'],
  ['mt. silver', 'MAPSEC_MT_SILVER'],
  ['mt silver', 'MAPSEC_MT_SILVER'],
  ['snowtop mountain', 'MAPSEC_SNOWTOP_MOUNTAIN'],
  ['victory road', 'MAPSEC_VICTORY_ROAD'],
  ['ruins of alph', 'MAPSEC_RUINS_OF_ALPH'],
  ['lake of rage', 'MAPSEC_LAKE_OF_RAGE'],
  ['ilex forest', 'MAPSEC_ILEX_FOREST'],
  ['cherrygrove city', 'MAPSEC_CHERRYGROVE_CITY'],
  ['violet city', 'MAPSEC_VIOLET_CITY'],
  ['azalea town', 'MAPSEC_AZALEA_TOWN'],
  ['goldenrod city', 'MAPSEC_GOLDENROD_CITY'],
  ['goldenrod', 'MAPSEC_GOLDENROD_CITY'],
  ['cianwood city', 'MAPSEC_CIANWOOD_CITY'],
  ['cianwood', 'MAPSEC_CIANWOOD_CITY'],
  ['olivine city', 'MAPSEC_OLIVINE_CITY'],
  ['ecruteak city', 'MAPSEC_ECRUTEAK_CITY'],
  ['mahogany town', 'MAPSEC_MAHOGANY_TOWN'],
  ['blackthorn city', 'MAPSEC_BLACKTHORN_CITY'],
  ['new bark town', 'MAPSEC_NEW_BARK_TOWN'],
  ['rinto village', 'MAPSEC_RINTO_VILLAGE'],
  ['battle factory', 'MAPSEC_BATTLE_FACTORY'],
  ['battle tower', 'MAPSEC_BATTLE_TOWER'],
  ['indigo plateau', 'MAPSEC_INDIGO_PLATEAU'],
  ['safari zone', 'MAPSEC_SAFARI_ZONE'],
  ['slowpoke well', 'MAPSEC_SLOWPOKE_WELL'],
  ['union cave', 'MAPSEC_UNION_CAVE'],
  ['dark cave', 'MAPSEC_DARK_CAVE'],
  ['ice path', 'MAPSEC_ICE_PATH'],
  ['whirl islands', 'MAPSEC_WHIRL_ISLANDS'],
  ['spear pillar', 'MAPSEC_SPEAR_PILLAR'],
  ['embedded tower', 'MAPSEC_EMBEDDED_TOWER'],
  ['dream garden', 'MAPSEC_DREAM_GARDEN'],
  ['railway cave', 'MAPSEC_RAILWAY_CAVE'],
  ['tohjo falls', 'MAPSEC_TOHJO_FALLS'],
  ['tohjo pass', 'MAPSEC_TOHJO_PASS'],
  ['national park', 'MAPSEC_NATIONAL_PARK'],
];

const NOTABLE_MOVES = [
  'Dragon Pulse',
  'Spacial Rend',
  'Rock Climb',
  'Waterfall',
  'Surf',
  'Strength',
  'False Swipe',
  'Rock Smash',
];

const NOTABLE_ABILITIES = [
  'Battle Bond',
  'Own Tempo',
  'Pickup',
  'Compound Eyes',
  'Flame Body',
  'Synchronize',
  'Magma Armor',
  'Cute Charm',
  'Sticky Hold',
  'Suction Cups',
  'Static',
  'Magnet Pull',
];

const GUIDE_ITEMS_EXTRA = [
  'Shiny Genome',
  'Beckoning Bell',
  'Unremarkable Teacup',
  'Masterpiece Teacup',
  'Ability Patch',
  'Ability Capsule',
  'Exp. Share',
  'Exp Share',
  'Lucky Egg',
  'Mega Ring',
  'Bondstone',
  'Rare Candy',
  'PP Up',
  'PP Max',
  'Shiny Charm',
  'Oval Charm',
  'Catching Charm',
  'Escape Rope',
  'Max Repel',
  'Super Repel',
  'Repel',
  'Everstone',
  'Eviolite',
  'Sun Stone',
  'Leaf Stone',
  'Ice Stone',
  'Fire Stone',
  'Water Stone',
  'Thunder Stone',
  'Moon Stone',
  'Dusk Stone',
  'Dawn Stone',
  'Shiny Stone',
  'Link Cable',
  'Light Clay',
  'Smooth Rock',
  'Stardust',
  'Bottle Cap',
  'Gold Bottle Cap',
  'Destiny Knot',
  'Adamant Orb',
  'Lustrous Orb',
  'Griseous Orb',
  'Prison Bottle',
  'Red Orb',
  'Blue Orb',
  'N-Solarizer',
  'N-Lunarizer',
  'DNA Splicers',
  'Reins of Unity',
  'Reveal Glass',
  'Gracidea',
  'Meteorite',
  'Choice Band',
  'Choice Scarf',
  'Choice Specs',
  'Leftovers',
  'Life Orb',
  'Focus Sash',
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const linkerCache = new WeakMap<AtlasCoreData, CompiledGuideLinker>();

export function getGuideLinker(core: AtlasCoreData): CompiledGuideLinker {
  const cached = linkerCache.get(core);
  if (cached) return cached;

  const lookup = new Map<string, GuideEntityMatch>();

  const register = (phrase: string, match: GuideEntityMatch, force = false) => {
    const key = phrase.trim().toLowerCase();
    if (!key || key.length < 3) return;
    if (!force && lookup.has(key)) return;
    lookup.set(key, match);
  };

  // 1. Items (explicit curated + all multi-word / safe single-word items from core.items)
  for (const itemName of GUIDE_ITEMS_EXTRA) {
    const item = core.itemByNameLower.get(itemName.toLowerCase());
    if (item) {
      register(
        itemName,
        {
          kind: 'item',
          constant: item.constant,
          slug: item.slug,
          name: item.name,
          icon: item.itemIcon,
        },
        true
      );
    }
  }
  for (const item of core.items) {
    const lower = item.name.toLowerCase();
    if (!lower || lower.length < 5) continue;
    if (AMBIGUOUS_ITEM_WORDS.has(lower)) continue;
    // Require multi-word OR distinctive suffixes/names for auto-linking to avoid noisy prose hits
    const isMultiWord = /\s|-/.test(item.name);
    if (!isMultiWord && !/(stone|ball|charm|orb|mint|berry|herba|bottle|incense|fossil|shard|nugget|candy|elixir|ether|vitamin|protein|calcium|carbos|iron|zinc|feather|scale|fang|plate|splicers|glass|bell|ring|share|eviolite|everstone|leftovers|stardust)$/i.test(item.name)) {
      continue;
    }
    register(item.name, {
      kind: 'item',
      constant: item.constant,
      slug: item.slug,
      name: item.name,
      icon: item.itemIcon,
    });
  }

  // 2. Map regions (explicit aliases + core.mapRegions)
  for (const [phrase, regionId] of SPECIAL_REGION_ALIASES) {
    const region = core.regionById.get(regionId);
    if (region) {
      register(phrase, { kind: 'map', regionId, name: region.name }, true);
    }
  }
  for (const r of [...core.mapRegions.regions, ...core.mapRegions.offMap]) {
    if (r.name.length >= 5) {
      register(r.name, { kind: 'map', regionId: r.id, name: r.name });
    }
  }

  // 3. Special Pokémon aliases + base species names
  for (const [phrase, slug] of SPECIAL_SPECIES_ALIASES) {
    const sp = core.speciesBySlug.get(slug);
    if (sp) {
      register(phrase, { kind: 'pokemon', slug: sp.slug, name: sp.name, sprite: sp.sprite }, true);
    }
  }
  for (const sp of core.species) {
    if (sp.formLabel) continue;
    const lower = sp.name.toLowerCase();
    if (lower.length < 4 || AMBIGUOUS_SPECIES_WORDS.has(lower)) continue;
    // Skip duplicate alternate-form base names so the first canonical dex entry wins
    register(sp.name, { kind: 'pokemon', slug: sp.slug, name: sp.name, sprite: sp.sprite });
  }

  // 4. Notable moves & abilities mentioned in Soul Gold guides
  for (const mvName of NOTABLE_MOVES) {
    const mv = core.moveByNameLower.get(mvName.toLowerCase());
    if (mv) {
      register(mvName, { kind: 'move', constant: mv.constant, slug: mv.slug, name: mv.name }, true);
    }
  }
  for (const abName of NOTABLE_ABILITIES) {
    const ab = core.abilityByNameLower.get(abName.toLowerCase());
    if (ab) {
      register(abName, { kind: 'ability', constant: ab.constant, slug: ab.slug, name: ab.name }, true);
    }
  }

  // 5. Atlas cross-tab mentions
  register('battle frontier', { kind: 'tab', page: 'frontier', name: 'Battle Frontier' }, true);
  register('achievement milestones guide', { kind: 'guide', docSlug: 'achievement-rewards', name: 'Trophy milestones' }, true);

  // Longest phrases first so "Galarian Articuno" beats "Articuno", "Goldenrod Shore" beats "Goldenrod"
  const phrases = Array.from(lookup.keys()).sort((a, b) => b.length - a.length);
  const pattern = phrases.map(escapeRegex).join('|');
  // Word boundaries allowing hyphens/apostrophes inside phrases
  const regex = new RegExp(`(?<![A-Za-z0-9'])(?:${pattern})(?![A-Za-z0-9'])`, 'gi');

  const compiled: CompiledGuideLinker = { regex, lookup };
  linkerCache.set(core, compiled);
  return compiled;
}

export function tokenizeGuideText(text: string, linker: CompiledGuideLinker): GuideTextSegment[] {
  if (!text || text.length < 3) return [{ text }];
  const segments: GuideTextSegment[] = [];
  let lastIndex = 0;
  linker.regex.lastIndex = 0;

  let m: RegExpExecArray | null;
  while ((m = linker.regex.exec(text)) !== null) {
    const matchText = m[0];
    const entity = linker.lookup.get(matchText.toLowerCase());
    if (!entity) continue;

    if (m.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, m.index) });
    }
    segments.push({ text: matchText, entity });
    lastIndex = m.index + matchText.length;
  }

  if (lastIndex === 0) return [{ text }];
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }
  return segments;
}

/**
 * Strip upstream Pandoc/kramdown `{small}` image modifiers so they never render
 * as literal text next to Hidden Grotto and Trophy screenshots.
 */
export function preprocessGuideMarkdown(content: string): string {
  return content.replace(/(!\[[^\]]*\]\([^)]+\))\{[^}]+\}/g, '$1');
}

/** Extract level 2 & 3 headings for the sticky "On This Page" table of contents. */
export function extractGuideToc(content: string): GuideTocItem[] {
  const items: GuideTocItem[] = [];
  const seen = new Map<string, number>();
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!match) continue;
    const hashes = match[1]!;
    // Strip markdown links like [Bondstone](https://...) down to plain text
    const rawText = match[2]!
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[`*_]/g, '')
      .replace(/[:.]+$/, '')
      .trim();
    if (!rawText) continue;
    const baseSlug = slugify(rawText);
    if (!baseSlug) continue;
    const count = seen.get(baseSlug) ?? 0;
    seen.set(baseSlug, count + 1);
    const id = count === 0 ? `guide-${baseSlug}` : `guide-${baseSlug}-${count}`;
    items.push({
      id,
      level: hashes.length === 2 ? 2 : 3,
      text: rawText,
    });
  }
  return items;
}
