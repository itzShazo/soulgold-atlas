import { useEffect, useMemo, useRef, useState } from 'react';
import { Backpack, BookOpen, Disc3, MapPin, Search, Sparkles, Swords, X } from 'lucide-react';
import { type AtlasCoreData } from '../lib/data';
import { mapHref, navigate, pokemonHref } from '../lib/router';
import { useUi } from '../lib/ui-state';
import { ItemIcon, PokemonSprite } from './Badges';

interface PaletteResult {
  id: string;
  group: 'Area' | 'Pokémon' | 'Move' | 'Ability' | 'Item' | 'TM/HM' | 'Trainer';
  label: string;
  sub: string;
  sprite?: string | null;
  icon?: 'item' | 'map' | 'move' | 'ability' | 'machine' | 'trainer';
  onSelect: () => void;
}

export function CommandPalette({ core }: { core: AtlasCoreData }) {
  const { searchOpen, setSearchOpen, openEntity } = useUi();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  const results = useMemo<PaletteResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: PaletteResult[] = [];
    const limit = q ? 8 : 4;

    // Areas / Regions
    const regions = [...core.mapRegions.regions, ...core.mapRegions.offMap];
    let rCount = 0;
    for (const r of regions) {
      if (q && !r.name.toLowerCase().includes(q)) continue;
      out.push({
        id: `reg:${r.id}`,
        group: 'Area',
        label: r.name,
        sub: r.kind === 'offmap' ? 'Off-map area' : 'Region map location',
        icon: 'map',
        onSelect: () => {
          window.location.hash = mapHref(r.id);
          setSearchOpen(false);
        },
      });
      if (++rCount >= (q ? 6 : 3)) break;
    }

    // Pokémon
    let pCount = 0;
    for (const sp of core.species) {
      if (q && !sp.name.toLowerCase().includes(q) && String(sp.dex) !== q) continue;
      out.push({
        id: `sp:${sp.constant}`,
        group: 'Pokémon',
        label: sp.name,
        sub: `Dex #${sp.dex} · BST ${sp.bst}`,
        sprite: sp.sprite,
        onSelect: () => {
          window.location.hash = pokemonHref(sp.slug);
          setSearchOpen(false);
        },
      });
      if (++pCount >= limit) break;
    }

    if (q) {
      // Moves
      let mCount = 0;
      for (const mv of Object.values(core.moves)) {
        if (!mv.name || mv.name === '-' || !mv.name.toLowerCase().includes(q)) continue;
        out.push({
          id: `mv:${mv.constant}`,
          group: 'Move',
          label: mv.name,
          sub: `${mv.type.replace('TYPE_', '')} · Pow ${mv.power || '—'}`,
          icon: 'move',
          onSelect: () => {
            openEntity({ kind: 'move', key: mv.constant });
            setSearchOpen(false);
          },
        });
        if (++mCount >= 6) break;
      }

      // Abilities
      let abCount = 0;
      for (const ab of Object.values(core.abilities)) {
        if (!ab.name || ab.name.startsWith('---') || !ab.name.toLowerCase().includes(q)) continue;
        out.push({
          id: `ab:${ab.constant}`,
          group: 'Ability',
          label: ab.name,
          sub: ab.description.slice(0, 56),
          icon: 'ability',
          onSelect: () => {
            openEntity({ kind: 'ability', key: ab.constant });
            setSearchOpen(false);
          },
        });
        if (++abCount >= 5) break;
      }

      // Machines
      let mcCount = 0;
      for (const mc of core.machines) {
        if (!mc.name.toLowerCase().includes(q) && !mc.label.toLowerCase().includes(q)) continue;
        out.push({
          id: `mc:${mc.slug}`,
          group: 'TM/HM',
          label: mc.name,
          sub: mc.location || 'Machine',
          icon: 'machine',
          onSelect: () => {
            openEntity({ kind: 'machine', key: mc.slug });
            setSearchOpen(false);
          },
        });
        if (++mcCount >= 5) break;
      }

      // Items
      let itCount = 0;
      for (const it of core.items) {
        if (!it.name.toLowerCase().includes(q)) continue;
        out.push({
          id: `it:${it.constant}`,
          group: 'Item',
          label: it.name,
          sub: it.description.slice(0, 56),
          sprite: it.itemIcon,
          icon: 'item',
          onSelect: () => {
            openEntity({ kind: 'item', key: it.constant });
            setSearchOpen(false);
          },
        });
        if (++itCount >= 5) break;
      }

      // Trainers
      let tCount = 0;
      for (const tr of core.trainers) {
        if (!tr.displayName.toLowerCase().includes(q)) continue;
        const loc = tr.locations[0];
        const locInfo = loc ? core.locationMap.trainers[loc] : null;
        out.push({
          id: `tr:${tr.constant}:${tr.difficulty}`,
          group: 'Trainer',
          label: tr.displayName,
          sub: `${loc ?? 'Trainer'} · Avg Lv ${tr.averageLevel}`,
          sprite: tr.sprite,
          icon: 'trainer',
          onSelect: () => {
            if (locInfo) {
              window.location.hash = mapHref(locInfo.regionId, null, 'trainers');
            } else {
              navigate('trainers');
            }
            setSearchOpen(false);
          },
        });
        if (++tCount >= 5) break;
      }
    }

    return out;
  }, [core, query, openEntity, setSearchOpen]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <button
        type="button"
        onClick={() => setSearchOpen(false)}
        className="absolute inset-0 bg-[var(--sg-backdrop)] backdrop-blur-[2px]"
        aria-label="Close search"
      />

      <div className="pokenav-panel-elevated animate-sheet-in relative z-10 w-full max-w-[600px] overflow-hidden rounded-xl">
        <div className="flex items-center gap-2.5 border-b border-[var(--sg-border)] bg-[var(--sg-surface)] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[var(--sg-amber)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && results[activeIdx]) {
                e.preventDefault();
                results[activeIdx]!.onSelect();
              }
            }}
            placeholder="Jump to Route, Pokémon, Move, Ability, Item, TM, or Trainer…"
            className="w-full bg-transparent text-sm text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded p-1 text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="max-h-[55vh] overflow-y-auto py-1.5">
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-[var(--sg-muted)]">
              No matches for &ldquo;{query}&rdquo;.
            </li>
          ) : (
            results.map((r, i) => {
              const active = i === activeIdx;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(i)}
                    onClick={r.onSelect}
                    className={`flex w-full items-center gap-3 px-3.5 py-2 text-left text-xs transition-colors ${
                      active ? 'bg-[var(--sg-amber-soft)]' : 'hover:bg-[var(--sg-surface-hover)]'
                    }`}
                  >
                    {r.sprite && r.icon === 'item' ? (
                      <ItemIcon src={r.sprite} alt={r.label} size={24} />
                    ) : r.sprite ? (
                      <PokemonSprite src={r.sprite} alt={r.label} size={28} />
                    ) : r.icon === 'map' ? (
                      <MapPin className="h-4 w-4 shrink-0 text-[var(--sg-teal)]" />
                    ) : r.icon === 'move' ? (
                      <BookOpen className="h-4 w-4 shrink-0 text-[var(--sg-amber)]" />
                    ) : r.icon === 'ability' ? (
                      <Sparkles className="h-4 w-4 shrink-0 text-[var(--sg-amber-bright)]" />
                    ) : r.icon === 'machine' ? (
                      <Disc3 className="h-4 w-4 shrink-0 text-[var(--sg-teal)]" />
                    ) : r.icon === 'trainer' ? (
                      <Swords className="h-4 w-4 shrink-0 text-[var(--sg-danger)]" />
                    ) : (
                      <Backpack className="h-4 w-4 shrink-0 text-[var(--sg-muted)]" />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-[var(--sg-text)]">{r.label}</div>
                      <div className="truncate text-[10px] text-[var(--sg-muted)]">{r.sub}</div>
                    </div>

                    <span className="shrink-0 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--sg-muted)]">
                      {r.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3.5 py-1.5 text-[10px] text-[var(--sg-muted)]">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span className="font-mono-data">Cmd/Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
