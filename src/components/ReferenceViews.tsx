import { type ReactNode, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  type AtlasCoreData,
  loadFrontierData,
  loadGuidesData,
  resolveAbility,
  resolveMove,
  resolveSpecies,
} from '../lib/data';
import {
  STAT_LABELS,
  formatPocket,
  normalizeCategoryKey,
  normalizeTypeKey,
  prettifyConstant,
  slugify,
} from '../lib/format';
import { useNuzlocke } from '../lib/nuzlocke';
import { mapHref, pokemonHref, useRoute } from '../lib/router';
import { useUi } from '../lib/ui-state';
import { type FrontierData, type GuideEntry, trainerKey } from '../lib/types';
import { CategoryBadge, ItemIcon, PanelEmpty, PokemonSprite, TypeBadge } from './Badges';

const ALL_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];

const CATEGORIES = ['legendary', 'regional', 'paradox', 'mythical', 'mega', 'fossil'];

/* -------------------------------------------------------------------------- */
/* POKÉDEX VIEW                                                               */
/* -------------------------------------------------------------------------- */

export function PokedexView({ core }: { core: AtlasCoreData }) {
  const { activeRun, toggleSpeciesCaught } = useNuzlocke();
  const [query, setQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [typeMode, setTypeMode] = useState<'OR' | 'AND'>('OR');
  const [category, setCategory] = useState<string>('all');
  const [caughtFilter, setCaughtFilter] = useState<'all' | 'caught' | 'missing'>('all');
  const [sortBy, setSortBy] = useState<'dex' | 'bst' | 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'>('dex');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleType = (t: string) => {
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = core.species.filter((sp) => {
      if (q && !sp.name.toLowerCase().includes(q) && String(sp.dex) !== q) return false;
      if (category !== 'all' && !sp.categories.includes(category)) return false;
      const caught = Boolean(activeRun.caughtSpecies[sp.constant]);
      if (caughtFilter === 'caught' && !caught) return false;
      if (caughtFilter === 'missing' && caught) return false;
      if (selectedTypes.length > 0) {
        const spTypes = sp.types.map(normalizeTypeKey);
        if (typeMode === 'OR') {
          if (!selectedTypes.some((t) => spTypes.includes(t))) return false;
        } else {
          if (!selectedTypes.every((t) => spTypes.includes(t))) return false;
        }
      }
      return true;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      const av = sortBy === 'dex' ? a.dex : sortBy === 'bst' ? a.bst : a.stats[sortBy];
      const bv = sortBy === 'dex' ? b.dex : sortBy === 'bst' ? b.bst : b.stats[sortBy];
      if (av !== bv) return (av - bv) * mult;
      return a.id - b.id;
    });
    return list;
  }, [core.species, query, selectedTypes, typeMode, category, caughtFilter, sortBy, sortDir, activeRun.caughtSpecies]);

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir(col === 'dex' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
              Pokédex
            </h1>
            <p className="mt-0.5 text-xs text-[var(--sg-muted)]">
              Showing <strong className="font-mono-data text-[var(--sg-text)]">{filtered.length}</strong> of{' '}
              {core.species.length} entries &amp; forms
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search Pokémon or #…" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)] focus:border-[var(--sg-amber)] focus:outline-none"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="capitalize">
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
            <select
              value={caughtFilter}
              onChange={(e) => setCaughtFilter(e.target.value as 'all' | 'caught' | 'missing')}
              className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)] focus:border-[var(--sg-amber)] focus:outline-none"
            >
              <option value="all">All status</option>
              <option value="caught">Caught only</option>
              <option value="missing">Uncaught only</option>
            </select>
          </div>
        </div>

        {/* Type chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--sg-border)] pt-3">
          {ALL_TYPES.map((t) => {
            const active = selectedTypes.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleType(t)}
                className={`rounded transition-transform ${
                  active ? 'ring-2 ring-[var(--sg-amber-bright)] scale-[1.03]' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <TypeBadge type={t} compact />
              </button>
            );
          })}
          {selectedTypes.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setTypeMode((m) => (m === 'OR' ? 'AND' : 'OR'))}
                className="ml-1 rounded border border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] px-2 py-0.5 font-mono-data text-[10px] font-bold text-[var(--sg-amber-bright)]"
              >
                {typeMode}
              </button>
              <button
                type="button"
                onClick={() => setSelectedTypes([])}
                className="text-[11px] text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
              >
                Clear
              </button>
            </>
          )}
        </div>
      </section>

      <section className="pokenav-panel overflow-hidden rounded-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[10px] uppercase text-[var(--sg-muted)]">
              <tr>
                <th className="py-2 pl-3 pr-2 w-10">✓</th>
                <SortTh label="#" active={sortBy === 'dex'} dir={sortDir} onClick={() => handleSort('dex')} />
                <th className="py-2 pr-3">Pokémon</th>
                <th className="py-2 pr-3">Type</th>
                {STAT_LABELS.map((s) => (
                  <SortTh
                    key={s.key}
                    label={s.short}
                    align="right"
                    active={sortBy === s.key}
                    dir={sortDir}
                    onClick={() => handleSort(s.key)}
                  />
                ))}
                <SortTh label="BST" align="right" active={sortBy === 'bst'} dir={sortDir} onClick={() => handleSort('bst')} />
                <th className="py-2 pl-3 pr-3 hidden xl:table-cell">Abilities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sg-border)]/60">
              {filtered.map((sp) => {
                const caught = Boolean(activeRun.caughtSpecies[sp.constant]);
                return (
                  <tr key={sp.constant} className="hover:bg-[var(--sg-surface-hover)]/50">
                    <td className="py-1.5 pl-3 pr-2">
                      <button
                        type="button"
                        onClick={() => toggleSpeciesCaught(sp.constant)}
                        className={`rounded border p-1 ${
                          caught
                            ? 'border-[var(--sg-success)] bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                            : 'border-[var(--sg-border)] text-transparent hover:border-[var(--sg-muted)] hover:text-[var(--sg-muted)]'
                        }`}
                        aria-label={`Mark ${sp.name} caught`}
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </td>
                    <td className="py-1.5 pr-2 font-mono-data text-[var(--sg-muted)]">{sp.dex}</td>
                    <td className="py-1.5 pr-3">
                      <a href={pokemonHref(sp.slug)} className="inline-flex items-center gap-2 group">
                        <PokemonSprite src={sp.sprite} alt={sp.name} size={32} />
                        <span className="font-semibold text-[var(--sg-text)] group-hover:text-[var(--sg-amber-bright)] group-hover:underline">
                          {sp.name}
                        </span>
                      </a>
                    </td>
                    <td className="py-1.5 pr-3">
                      <div className="flex gap-1">
                        {sp.types.map((t) => (
                          <TypeBadge key={t} type={t} compact />
                        ))}
                      </div>
                    </td>
                    {STAT_LABELS.map((s) => (
                      <td key={s.key} className="py-1.5 pr-2 text-right font-mono-data text-[var(--sg-text-secondary)]">
                        {sp.stats[s.key]}
                      </td>
                    ))}
                    <td className="py-1.5 pr-2 text-right font-mono-data font-bold text-[var(--sg-amber-bright)]">
                      {sp.bst}
                    </td>
                    <td className="py-1.5 pl-3 pr-3 hidden xl:table-cell text-[10px] text-[var(--sg-muted)]">
                      {sp.abilities.map((a) => core.abilityByConstant.get(a)?.name ?? prettifyConstant(a, 'ABILITY_')).join(', ')}
                      {sp.innates.length > 0 && (
                        <span className="ml-1 text-[var(--sg-amber-bright)]">
                          · {sp.innates.map((a) => core.abilityByConstant.get(a)?.name ?? prettifyConstant(a, 'ABILITY_')).join(', ')}
                        </span>
                      )}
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

/* -------------------------------------------------------------------------- */
/* MOVEDEX VIEW                                                               */
/* -------------------------------------------------------------------------- */

export function MovesView({ core }: { core: AtlasCoreData }) {
  const { openEntity } = useUi();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');

  const moves = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(core.moves)
      .filter((m) => {
        if (!m.name || m.name === '-') return false;
        if (q && !m.name.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) return false;
        if (typeFilter !== 'all' && normalizeTypeKey(m.type) !== typeFilter) return false;
        if (catFilter !== 'all' && normalizeCategoryKey(m.category) !== catFilter) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [core.moves, query, typeFilter, catFilter]);

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
        <div>
          <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
            Movedex
          </h1>
          <p className="mt-0.5 text-xs text-[var(--sg-muted)]">{moves.length} moves</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search moves…" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)]"
          >
            <option value="all">All types</option>
            {ALL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)]"
          >
            <option value="all">All categories</option>
            <option value="physical">Physical</option>
            <option value="special">Special</option>
            <option value="status">Status</option>
          </select>
        </div>
      </section>

      <section className="pokenav-panel overflow-hidden rounded-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[10px] uppercase text-[var(--sg-muted)]">
              <tr>
                <th className="py-2 pl-3 pr-3">Move</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Cat</th>
                <th className="py-2 pr-3 text-right">Pow</th>
                <th className="py-2 pr-3 text-right">Acc</th>
                <th className="py-2 pr-3 text-right">PP</th>
                <th className="py-2 pr-3 hidden md:table-cell">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sg-border)]/60">
              {moves.map((m) => (
                <tr
                  key={m.constant}
                  onClick={() => openEntity({ kind: 'move', key: m.constant })}
                  className="cursor-pointer hover:bg-[var(--sg-surface-hover)]/50"
                >
                  <td className="py-2 pl-3 pr-3 font-semibold text-[var(--sg-text)]">{m.name}</td>
                  <td className="py-2 pr-3"><TypeBadge type={m.type} compact /></td>
                  <td className="py-2 pr-3"><CategoryBadge category={m.category} /></td>
                  <td className="py-2 pr-3 text-right font-mono-data">{m.power > 0 ? m.power : '—'}</td>
                  <td className="py-2 pr-3 text-right font-mono-data">{m.accuracy > 0 ? `${m.accuracy}%` : '—'}</td>
                  <td className="py-2 pr-3 text-right font-mono-data text-[var(--sg-muted)]">{m.pp}</td>
                  <td className="py-2 pr-3 hidden md:table-cell text-[var(--sg-text-secondary)] max-w-md truncate">
                    {m.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ABILITIES VIEW                                                             */
/* -------------------------------------------------------------------------- */

export function AbilitiesView({ core }: { core: AtlasCoreData }) {
  const { openEntity } = useUi();
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(core.abilities)
      .filter((a) => {
        if (!a.name || a.name.startsWith('---')) return false;
        if (q && !a.name.toLowerCase().includes(q) && !a.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [core.abilities, query]);

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
        <div>
          <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
            Abilities
          </h1>
          <p className="mt-0.5 text-xs text-[var(--sg-muted)]">{list.length} abilities (including Soul Gold Innates)</p>
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Search abilities…" />
      </section>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((ab) => (
          <button
            key={ab.constant}
            type="button"
            onClick={() => openEntity({ kind: 'ability', key: ab.constant })}
            className="pokenav-panel flex flex-col gap-1.5 rounded-lg p-3 text-left transition-colors hover:border-[var(--sg-amber)] hover:bg-[var(--sg-surface-hover)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--sg-text)]">{ab.name}</span>
              {ab.usageCounts && (
                <div className="flex gap-1 font-mono-data text-[10px]">
                  <span
                    className="rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 text-[var(--sg-teal)]"
                    title="Regular / Hidden Pokémon"
                  >
                    {ab.usageCounts.base}
                  </span>
                  {ab.usageCounts.innate > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded bg-[var(--sg-amber-soft)] px-1.5 py-0.5 text-[var(--sg-amber-bright)]"
                      title="Innate Pokémon (Lv 75 / 85 / 95)"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      {ab.usageCounts.innate}
                    </span>
                  )}
                </div>
              )}
            </div>
            <p className="line-clamp-2 text-xs text-[var(--sg-muted)]">
              {ab.description || 'No description.'}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ITEMS VIEW                                                                 */
/* -------------------------------------------------------------------------- */

export function ItemsView({ core }: { core: AtlasCoreData }) {
  const { openEntity } = useUi();
  const [query, setQuery] = useState('');
  const [pocket, setPocket] = useState('all');

  const pockets = useMemo(() => {
    return Array.from(new Set(core.items.map((i) => i.pocket))).filter(Boolean).sort();
  }, [core.items]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return core.items.filter((it) => {
      if (pocket !== 'all' && it.pocket !== pocket) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.description.toLowerCase().includes(q) && !it.location.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [core.items, query, pocket]);

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
        <div>
          <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
            Items
          </h1>
          <p className="mt-0.5 text-xs text-[var(--sg-muted)]">{list.length} items</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search items or location…" />
          <select
            value={pocket}
            onChange={(e) => setPocket(e.target.value)}
            className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)]"
          >
            <option value="all">All pockets</option>
            {pockets.map((p) => (
              <option key={p} value={p}>
                {formatPocket(p)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((it) => (
          <button
            key={it.constant}
            type="button"
            onClick={() => openEntity({ kind: 'item', key: it.constant })}
            className="pokenav-panel flex items-start gap-3 rounded-lg p-3 text-left transition-colors hover:border-[var(--sg-teal)] hover:bg-[var(--sg-surface-hover)]"
          >
            <ItemIcon src={it.itemIcon} alt={it.name} size={32} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-bold text-[var(--sg-text)]">{it.name}</span>
                <span className="shrink-0 text-[9px] uppercase text-[var(--sg-teal)]">
                  {formatPocket(it.pocket)}
                </span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-xs text-[var(--sg-muted)]">{it.description}</p>
              {it.location && (
                <p className="mt-1 truncate text-[10px] text-[var(--sg-amber-bright)]">
                  {it.location}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MACHINES (TMs / HMs) VIEW                                                  */
/* -------------------------------------------------------------------------- */

export function MachinesView({ core }: { core: AtlasCoreData }) {
  const { openEntity } = useUi();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'TM' | 'HM'>('all');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return core.machines.filter((m) => {
      if (kind !== 'all' && m.kind !== kind) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.location.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [core.machines, query, kind]);

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
        <div>
          <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
            TMs &amp; HMs
          </h1>
          <p className="mt-0.5 text-xs text-[var(--sg-muted)]">{list.length} machines</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search TM/HM or location…" />
          <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]">
            {(['all', 'TM', 'HM'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`px-2.5 py-1.5 text-xs font-semibold ${
                  kind === k ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]' : 'text-[var(--sg-muted)]'
                }`}
              >
                {k === 'all' ? 'All' : k}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="pokenav-panel overflow-hidden rounded-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[10px] uppercase text-[var(--sg-muted)]">
              <tr>
                <th className="py-2 pl-3 pr-3">ID</th>
                <th className="py-2 pr-3">Move</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Cat</th>
                <th className="py-2 pr-3 text-right">Pow</th>
                <th className="py-2 pr-3">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sg-border)]/60">
              {list.map((mc) => (
                <tr
                  key={mc.slug}
                  onClick={() => openEntity({ kind: 'machine', key: mc.slug })}
                  className="cursor-pointer hover:bg-[var(--sg-surface-hover)]/50"
                >
                  <td className="py-2 pl-3 pr-3 font-mono-data font-bold text-[var(--sg-amber-bright)]">
                    {mc.label}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-[var(--sg-text)]">{mc.moveName}</td>
                  <td className="py-2 pr-3"><TypeBadge type={mc.type} compact /></td>
                  <td className="py-2 pr-3"><CategoryBadge category={mc.category} /></td>
                  <td className="py-2 pr-3 text-right font-mono-data">{mc.power > 0 ? mc.power : '—'}</td>
                  <td className="py-2 pr-3 text-[var(--sg-muted)]">{mc.location || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TRAINERS VIEW                                                              */
/* -------------------------------------------------------------------------- */

/* Canonical Johto / Soul Gold expected playthrough encounter order for all 93 trainer locations */
const ENCOUNTER_PATH_ORDER: ReadonlyArray<string> = [
  'New Bark Town',
  'Cherrygrove City',
  'Route 30',
  'Route 31',
  'Sprout Tower 1F',
  'Sprout Tower 2F',
  'Sprout Tower 3F',
  'Violet City Trainer School',
  'Violet City Gym',
  'Ruins of Alph Outside',
  'Route 32',
  'Union Cave 1F',
  'Union Cave B1F',
  'Union Cave B2F',
  'Route 33',
  'Slowpoke Well B1F',
  'Azalea Town',
  'Azalea Town Gym',
  'Ilex Forest',
  'Route 34',
  'Goldenrod Shore',
  'Goldenrod Apartment',
  'Goldenrod City Department Store 6F',
  'Goldenrod City Underground Tunnel',
  'Goldenrod City Underground Switches',
  'Goldenrod City Underground Storage',
  'Goldenrod City Gym',
  'Route 35',
  'National Park Normal',
  'Route 36',
  'Route 37',
  'Ecruteak City Theater',
  'Burned Tower 1F',
  'Ecruteak City Gym',
  'Route 38',
  'Route 39',
  'Olivine City Lighthouse',
  'Olivine City Cafe',
  'Olivine City Port Inside',
  'Route 40',
  'Route 41',
  'Cianwood City',
  'Cianwood Gym',
  'Olivine City Gym',
  'Route 42',
  'Mt Mortar 1F North',
  'Mt Mortar B1F',
  'Mt Mortar 2F',
  'Route 43',
  'Lake of Rage',
  'Rocket Hideout B1F',
  'Rocket Hideout B2F',
  'Rocket Hideout B3F',
  'Mahogany Town Gym',
  'Goldenrod City Radio Tower 1F',
  'Goldenrod City Radio Tower 2F',
  'Goldenrod City Radio Tower 3F',
  'Goldenrod City Radio Tower 4F',
  'Goldenrod City Radio Tower 5F',
  'Route 44',
  'Ice Path 1F',
  'Blackthorn City Gym',
  "Dragon's Den Cavern",
  'Route 45',
  'Route 46',
  'Bellchime Trail',
  'Route 27',
  'Route 26',
  'Victory Road 1F',
  'Pokemon League Wills Room',
  'Pokemon League Kogas Room',
  'Pokemon League Brunos Room',
  'Pokemon League Karens Room',
  'Pokemon League Champions Room',
  'Route 47',
  'South Shore',
  'Lost Woods',
  'Railway Cave',
  'Railway Cave 2F',
  'Vajra Desert West',
  'Vajra Desert East',
  'Vajra Desert East Cave',
  'Vajra Pyramid Floor 4',
  'Route 49',
  'Route 50',
  'Snowtop Mountain B1F',
  'Kitakami Border',
  'Kitakami Houses',
  'Kitakami Temple Battle Room',
  'Mt. Silver Summit Day',
  'Nameless Cave B2F',
  'Battle Cafe',
  'Title Defense',
];

const ENCOUNTER_PATH_INDEX = new Map<string, number>(
  ENCOUNTER_PATH_ORDER.map((loc, idx) => [loc, idx])
);

type TrainerSortMode = 'path' | 'level-asc' | 'level-desc' | 'name';

export function TrainersView({ core }: { core: AtlasCoreData }) {
  const { difficulty } = useUi();
  const { activeRun, toggleTrainerDefeated } = useNuzlocke();
  const [query, setQuery] = useState('');
  const [diffFilter, setDiffFilter] = useState<'all' | 'Normal' | 'Hard'>(difficulty);
  const [sortBy, setSortBy] = useState<TrainerSortMode>('path');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = core.trainers.filter((tr) => {
      if (diffFilter !== 'all' && tr.difficulty !== diffFilter) return false;
      if (q) {
        const hitName = tr.displayName.toLowerCase().includes(q);
        const hitLoc = tr.locations.some((l) => l.toLowerCase().includes(q));
        const hitMon = tr.party.some((p) => p.displayName.toLowerCase().includes(q));
        if (!hitName && !hitLoc && !hitMon) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'path') {
        const la = a.locations[0] ?? '';
        const lb = b.locations[0] ?? '';
        const ia = ENCOUNTER_PATH_INDEX.get(la) ?? 9999;
        const ib = ENCOUNTER_PATH_INDEX.get(lb) ?? 9999;
        if (ia !== ib) return ia - ib;
        if (la !== lb) return la.localeCompare(lb);
        if (a.averageLevel !== b.averageLevel) return a.averageLevel - b.averageLevel;
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === 'level-asc') {
        return a.averageLevel - b.averageLevel || a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === 'level-desc') {
        return b.averageLevel - a.averageLevel || a.displayName.localeCompare(b.displayName);
      }
      return a.displayName.localeCompare(b.displayName);
    });
    return sorted;
  }, [core.trainers, query, diffFilter, sortBy]);

  // Group into ordered location sections when sorting by Encounter Path
  const groupedByPath = useMemo(() => {
    if (sortBy !== 'path') return null;
    const groups: Array<{ location: string; orderIdx: number; trainers: typeof list }> = [];
    for (const tr of list) {
      const loc = tr.locations[0] ?? 'Other';
      const last = groups[groups.length - 1];
      if (last && last.location === loc) {
        last.trainers.push(tr);
      } else {
        groups.push({
          location: loc,
          orderIdx: ENCOUNTER_PATH_INDEX.get(loc) ?? -1,
          trainers: [tr],
        });
      }
    }
    return groups;
  }, [list, sortBy]);

  const renderCard = (tr: (typeof list)[number]) => {
    const key = trainerKey(tr.constant, tr.difficulty);
    const defeated = Boolean(activeRun.defeatedTrainers[key]);
    const loc = tr.locations[0];
    const locInfo = loc ? core.locationMap.trainers[loc] : null;
    return (
      <article key={key} className="pokenav-panel flex flex-col gap-2 rounded-lg p-3">
        <div className="flex items-center gap-2.5">
          <PokemonSprite
            src={tr.sprite}
            alt={tr.displayName}
            size={38}
            className="rounded bg-[var(--sg-bg-subtle)]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2
                className={`truncate text-sm font-bold ${
                  defeated ? 'line-through text-[var(--sg-muted)]' : 'text-[var(--sg-text)]'
                }`}
              >
                {tr.displayName}
              </h2>
              {tr.difficulty === 'Hard' && (
                <span className="rounded bg-[var(--sg-danger-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sg-danger)]">
                  Hard
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {locInfo ? (
                <a
                  href={mapHref(locInfo.regionId, null, 'trainers')}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--sg-teal)] hover:underline"
                >
                  <MapPin className="h-3 w-3" /> {loc}
                </a>
              ) : (
                <span className="text-[11px] text-[var(--sg-muted)]">{loc ?? '—'}</span>
              )}
              <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                · Avg Lv {tr.averageLevel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleTrainerDefeated(key)}
            className={`rounded border px-2 py-1 text-[10px] font-semibold ${
              defeated
                ? 'border-[var(--sg-success)] bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                : 'border-[var(--sg-border)] text-[var(--sg-muted)] hover:border-[var(--sg-success)]'
            }`}
          >
            {defeated ? 'Done' : 'Defeat'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {tr.party.map((mon, idx) => {
            const sp = resolveSpecies(core, mon.constant);
            return sp ? (
              <a
                key={idx}
                href={pokemonHref(sp.slug)}
                className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 text-[10px] hover:border-[var(--sg-amber)]"
              >
                <PokemonSprite src={mon.sprite ?? sp.sprite} alt={mon.displayName} size={20} />
                <span>{mon.displayName}</span>
                <span className="font-mono-data text-[var(--sg-amber-bright)]">{mon.level}</span>
              </a>
            ) : null;
          })}
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
        <div>
          <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
            Trainers
          </h1>
          <p className="mt-0.5 text-xs text-[var(--sg-muted)]">
            {list.length} trainers
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Search trainer, route, or mon…" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as TrainerSortMode)}
            aria-label="Sort trainers"
            className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--sg-text)] focus:border-[var(--sg-amber)] focus:outline-none"
          >
            <option value="path">Sort: Encounter Path</option>
            <option value="level-asc">Sort: Level (Low → High)</option>
            <option value="level-desc">Sort: Level (High → Low)</option>
            <option value="name">Sort: Name (A → Z)</option>
          </select>
          <div className="inline-flex overflow-hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]">
            {(['all', 'Normal', 'Hard'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDiffFilter(d)}
                className={`px-2.5 py-1.5 text-xs font-semibold ${
                  diffFilter === d
                    ? d === 'Hard'
                      ? 'bg-[var(--sg-danger-soft)] text-[var(--sg-danger)]'
                      : 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                    : 'text-[var(--sg-muted)]'
                }`}
              >
                {d === 'all' ? 'All' : d}
              </button>
            ))}
          </div>
        </div>
      </section>

      {groupedByPath ? (
        <div className="flex flex-col gap-5">
          {groupedByPath.map((group) => {
            const locInfo = core.locationMap.trainers[group.location];
            return (
              <section key={group.location} className="flex flex-col gap-2.5">
                <header className="flex items-center justify-between gap-2 border-b border-[var(--sg-border)] pb-1.5">
                  <div className="flex items-center gap-2">
                    {group.orderIdx >= 0 && (
                      <span className="rounded bg-[var(--sg-amber-soft)] px-1.5 py-0.5 font-mono-data text-[10px] font-bold text-[var(--sg-amber-bright)]">
                        #{group.orderIdx + 1}
                      </span>
                    )}
                    <h2 className="font-pixel text-xs uppercase tracking-wider text-[var(--sg-teal)]">
                      {group.location}
                    </h2>
                    <span className="font-mono-data text-[10px] text-[var(--sg-muted)]">
                      ({group.trainers.length})
                    </span>
                  </div>
                  {locInfo && (
                    <a
                      href={mapHref(locInfo.regionId, null, 'trainers')}
                      className="text-[11px] font-medium text-[var(--sg-teal)] hover:underline"
                    >
                      Open on map →
                    </a>
                  )}
                </header>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                  {group.trainers.map(renderCard)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {list.map(renderCard)}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* FRONTIER SETS VIEW                                                         */
/* -------------------------------------------------------------------------- */

export function FrontierView({ core }: { core: AtlasCoreData }) {
  const { openEntity } = useUi();
  const [data, setData] = useState<FrontierData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 48;

  useEffect(() => {
    let active = true;
    loadFrontierData()
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e instanceof Error ? e.message : 'Failed to load Frontier sets.'));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.sets.filter((set) => {
      if (!q) return true;
      const spName = data.species[set[1]]?.name ?? set[1];
      const itemName = data.items[set[2]]?.name ?? set[2];
      const abName = core.abilityByConstant.get(set[3])?.name ?? set[3];
      const mvMatch = set[5].some((m) => (core.moveByConstant.get(m)?.name ?? m).toLowerCase().includes(q));
      return (
        spName.toLowerCase().includes(q) ||
        itemName.toLowerCase().includes(q) ||
        abName.toLowerCase().includes(q) ||
        set[0].toLowerCase().includes(q) ||
        mvMatch
      );
    });
  }, [data, query, core]);

  const slice = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 px-3 py-4 sm:px-5">
      <section className="pokenav-panel flex flex-wrap items-center justify-between gap-3 rounded-lg p-4">
        <div>
          <h1 className="font-pixel text-base uppercase tracking-wider text-[var(--sg-amber-bright)]">
            Battle Frontier Sets
          </h1>
          <p className="mt-0.5 text-xs text-[var(--sg-muted)]">
            {data ? `${filtered.length} of ${data.sets.length} sets` : 'Loading sets…'}
          </p>
        </div>
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(0);
          }}
          placeholder="Search species, item, ability, or move…"
        />
      </section>

      {error && <PanelEmpty title="Error" description={error} />}
      {data && (
        <>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {slice.map((set) => {
              const [setId, spConst, itemConst, abConst, nature, moves, evs] = set;
              const spInfo = data.species[spConst];
              const sp = resolveSpecies(core, spInfo?.link ?? spConst);
              const itemInfo = data.items[itemConst];
              const ab = resolveAbility(core, abConst);
              const evLabel = STAT_LABELS.map((s, i) => (evs[i] ? `${evs[i]} ${s.short}` : null))
                .filter(Boolean)
                .join(' / ');
              return (
                <article key={setId} className="pokenav-panel flex flex-col gap-2 rounded-lg p-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <PokemonSprite src={spInfo?.sprite ?? sp?.sprite} alt={spInfo?.name ?? spConst} size={40} />
                    <div className="min-w-0 flex-1">
                      {sp ? (
                        <a
                          href={pokemonHref(sp.slug)}
                          className="truncate text-sm font-bold text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)] hover:underline"
                        >
                          {spInfo?.name ?? sp.name}
                        </a>
                      ) : (
                        <span className="font-bold text-[var(--sg-text)]">{spInfo?.name ?? spConst}</span>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--sg-muted)]">
                        <span className="font-mono-data">{nature}</span>
                        <span>·</span>
                        <span className="text-[var(--sg-teal)]">{ab?.name ?? prettifyConstant(abConst, 'ABILITY_')}</span>
                      </div>
                    </div>
                  </div>
                  {itemInfo && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--sg-amber-bright)]">
                      <ItemIcon src={itemInfo.icon} alt={itemInfo.name} size={18} />
                      <span>{itemInfo.name}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1">
                    {moves.map((mc, i) => {
                      const mv = resolveMove(core, mc);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => mv && openEntity({ kind: 'move', key: mv.constant })}
                          className="flex items-center justify-between gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-left text-[10px] hover:border-[var(--sg-amber)]"
                        >
                          <span className="truncate">{mv?.name ?? prettifyConstant(mc, 'MOVE_')}</span>
                          {mv && <TypeBadge type={mv.type} compact />}
                        </button>
                      );
                    })}
                  </div>
                  {evLabel && (
                    <div className="font-mono-data text-[10px] text-[var(--sg-muted)]">EVs: {evLabel}</div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-3 text-xs">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="pokenav-btn rounded px-3 py-1 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-mono-data text-[var(--sg-muted)]">
              Page {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="pokenav-btn rounded px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* GUIDES VIEW                                                                */
/* -------------------------------------------------------------------------- */

function extractHeadingText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractHeadingText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    const el = node as { props?: { children?: ReactNode } };
    return extractHeadingText(el.props?.children);
  }
  return '';
}

export function GuidesView() {
  const { openEntity } = useUi();
  const route = useRoute();
  const [guides, setGuides] = useState<GuideEntry[] | null>(null);
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const requestedDoc = route.page === 'guides' ? route.query.get('doc') : null;
  const requestedSection = route.page === 'guides' ? route.query.get('section') : null;

  useEffect(() => {
    let active = true;
    loadGuidesData()
      .then((list) => {
        if (!active) return;
        const sorted = [...list].sort((a, b) => a.order - b.order);
        setGuides(sorted);
        const initial =
          requestedDoc && sorted.some((g) => g.slug === requestedDoc)
            ? requestedDoc
            : sorted[0]?.slug ?? '';
        setActiveSlug(initial);
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : 'Failed to load guides.'));
    return () => {
      active = false;
    };
  }, [requestedDoc]);

  useEffect(() => {
    if (!guides || !requestedDoc) return;
    if (guides.some((g) => g.slug === requestedDoc)) {
      setActiveSlug(requestedDoc);
    }
  }, [guides, requestedDoc]);

  useEffect(() => {
    if (!guides || !activeSlug || !requestedSection) return;
    const timer = window.setTimeout(() => {
      const target =
        document.getElementById(`guide-${requestedSection}`) ??
        document.getElementById(requestedSection);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [guides, activeSlug, requestedSection]);

  const current = guides?.find((g) => g.slug === activeSlug) ?? null;

  const headingId = (children: ReactNode) => `guide-${slugify(extractHeadingText(children))}`;

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-3 py-4 sm:px-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="pokenav-panel rounded-lg p-3 lg:sticky lg:top-[98px] lg:self-start">
          <h1 className="mb-2.5 flex items-center gap-1.5 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
            <BookOpen className="h-3.5 w-3.5" /> Guides
          </h1>
          <nav className="flex flex-col gap-1">
            {guides?.map((g) => (
              <button
                key={g.slug}
                type="button"
                onClick={() => {
                  setActiveSlug(g.slug);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`rounded border px-2.5 py-2 text-left text-xs transition-colors ${
                  activeSlug === g.slug
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] font-semibold text-[var(--sg-amber-bright)]'
                    : 'border-transparent text-[var(--sg-text-secondary)] hover:bg-[var(--sg-surface-hover)]'
                }`}
              >
                {g.title}
              </button>
            ))}
          </nav>
        </aside>

        <article className="pokenav-panel rounded-lg p-5">
          {error && <PanelEmpty title="Error" description={error} />}
          {!guides && !error && <p className="text-xs text-[var(--sg-muted)]">Loading guides…</p>}
          {current && (
            <div className="prose-sg text-sm leading-relaxed text-[var(--sg-text-secondary)]">
              <div className="mb-4 border-b border-[var(--sg-border)] pb-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--sg-teal)]">
                  {current.category}
                </span>
                <h2 className="mt-0.5 text-xl font-bold text-[var(--sg-amber-bright)]">
                  {current.title}
                </h2>
                {current.summary && <p className="mt-1 text-xs text-[var(--sg-muted)]">{current.summary}</p>}
              </div>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children, ...props }) => (
                    <h2
                      id={headingId(children)}
                      className="scroll-mt-28 mt-5 mb-2 text-lg font-bold text-[var(--sg-amber-bright)]"
                      {...props}
                    >
                      {children}
                    </h2>
                  ),
                  h2: ({ children, ...props }) => (
                    <h3
                      id={headingId(children)}
                      className="scroll-mt-28 mt-5 mb-2 border-b border-[var(--sg-border)] pb-1 text-base font-bold text-[var(--sg-text)]"
                      {...props}
                    >
                      {children}
                    </h3>
                  ),
                  h3: ({ children, ...props }) => (
                    <h4
                      id={headingId(children)}
                      className="scroll-mt-28 mt-4 mb-1.5 text-sm font-bold text-[var(--sg-teal)]"
                      {...props}
                    >
                      {children}
                    </h4>
                  ),
                  p: (props) => <p className="mb-3" {...props} />,
                  ul: (props) => <ul className="mb-3 list-disc pl-5 space-y-1" {...props} />,
                  ol: (props) => <ol className="mb-3 list-decimal pl-5 space-y-1" {...props} />,
                  a: ({ href, children, ...props }) => {
                    // 1. In-page anchor links (FAQ TOC) — prevent hash router from redirecting to #/map
                    if (href && href.startsWith('#') && !href.startsWith('#/')) {
                      const rawId = href.slice(1);
                      return (
                        <a
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            const target =
                              document.getElementById(`guide-${rawId}`) ??
                              document.getElementById(rawId);
                            target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="cursor-pointer text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                          {...props}
                        >
                          {children}
                        </a>
                      );
                    }

                    // 2. Rewrite upstream eemeliri.github.io/soulgold/* links to internal app routes/drawers
                    if (href) {
                      const pokeMatch = href.match(/^https:\/\/eemeliri\.github\.io\/soulgold\/pokedex\/([^/?#]+)\/?/);
                      if (pokeMatch?.[1]) {
                        return (
                          <a
                            href={pokemonHref(pokeMatch[1])}
                            className="font-medium text-[var(--sg-amber-bright)] underline decoration-[var(--sg-amber)]/40 hover:decoration-[var(--sg-amber)]"
                            {...props}
                          >
                            {children}
                          </a>
                        );
                      }

                      const itemMatch = href.match(/^https:\/\/eemeliri\.github\.io\/soulgold\/items\/([^/?#]+)\/?/);
                      if (itemMatch?.[1]) {
                        const itemSlug = itemMatch[1];
                        return (
                          <button
                            type="button"
                            onClick={() => openEntity({ kind: 'item', key: itemSlug })}
                            className="cursor-pointer font-medium text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                          >
                            {children}
                          </button>
                        );
                      }

                      const guideMatch = href.match(/^https:\/\/eemeliri\.github\.io\/soulgold\/guides\/([^/?#]+)\/?/);
                      if (guideMatch?.[1]) {
                        const targetSlug = guideMatch[1];
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSlug(targetSlug);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="cursor-pointer font-medium text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                          >
                            {children}
                          </button>
                        );
                      }
                    }

                    const isSafeExternal = Boolean(
                      href && /^https?:\/\//i.test(href)
                    );
                    const isSafeHref = Boolean(
                      href &&
                        (isSafeExternal ||
                          href.startsWith('#') ||
                          href.startsWith('/'))
                    );

                    return (
                      <a
                        href={isSafeHref ? href : undefined}
                        className="text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                        target={isSafeExternal ? '_blank' : undefined}
                        rel={isSafeExternal ? 'noopener noreferrer' : undefined}
                        {...props}
                      >
                        {children}
                      </a>
                    );
                  },
                  table: (props) => (
                    <div className="my-3 overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs" {...props} />
                    </div>
                  ),
                  th: (props) => (
                    <th className="border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 font-semibold text-[var(--sg-text)]" {...props} />
                  ),
                  td: (props) => (
                    <td className="border border-[var(--sg-border)] px-2.5 py-1.5" {...props} />
                  ),
                  code: (props) => (
                    <code className="rounded bg-[var(--sg-bg-subtle)] px-1 py-0.5 font-mono-data text-[11px] text-[var(--sg-amber-bright)]" {...props} />
                  ),
                  img: ({ src, alt }) => {
                    const resolved =
                      src && !src.startsWith('http') && src.includes('images/')
                        ? `https://eemeliri.github.io/soulgold/guides/${src.replace(/^\.?\//, '')}`
                        : src;
                    const isSafeImg = Boolean(
                      resolved &&
                        (/^https?:\/\//i.test(resolved) || resolved.startsWith('/'))
                    );
                    if (!isSafeImg) return null;
                    return (
                      <img
                        src={resolved}
                        alt={alt ?? ''}
                        loading="lazy"
                        className="my-2 max-w-full rounded border border-[var(--sg-border)]"
                      />
                    );
                  },
                }}
              >
                {current.content}
              </ReactMarkdown>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SHARED TABLE HELPERS                                                       */
/* -------------------------------------------------------------------------- */

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5 focus-within:border-[var(--sg-amber)]">
      <Search className="h-3.5 w-3.5 text-[var(--sg-muted)]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-44 bg-transparent text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:outline-none sm:w-52"
      />
    </div>
  );
}

function SortTh({
  label,
  active,
  dir,
  align = 'left',
  onClick,
}: {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  align?: 'left' | 'right';
  onClick: () => void;
}) {
  return (
    <th className={`py-2 pr-2 ${align === 'right' ? 'text-right' : ''}`}>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-0.5 uppercase hover:text-[var(--sg-text)] ${
          active ? 'text-[var(--sg-amber-bright)]' : ''
        }`}
      >
        {label}
        {active && (dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );
}
