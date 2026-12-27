import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Box,
  Check,
  Download,
  Heart,
  MapPin,
  Plus,
  Shield,
  Skull,
  Trash2,
  Upload,
} from 'lucide-react';
import { type AtlasCoreData, resolveSpecies } from '../lib/data';
import { type EncounterStatus, type MonLifeStatus, computeActiveLevelCap, useNuzlocke } from '../lib/nuzlocke';
import { mapHref, pokemonHref } from '../lib/router';
import { useUi } from '../lib/ui-state';
import { PanelEmpty, PokemonSprite, StatusDot } from './Badges';

export function NuzlockeManagerView({ core }: { core: AtlasCoreData }) {
  const { difficulty } = useUi();
  const {
    state,
    activeRun,
    switchRun,
    createNewRun,
    renameRun,
    deleteRun,
    toggleDupesClause,
    setEncounter,
    toggleBadge,
    exportJson,
    importJson,
  } = useNuzlocke();

  const [newRunName, setNewRunName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(activeRun.name);
  const [logFilter, setLogFilter] = useState<'all' | EncounterStatus>('all');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const levelCap = useMemo(
    () => computeActiveLevelCap(core.gymCaps, activeRun, difficulty),
    [core.gymCaps, activeRun, difficulty]
  );

  // Split caught encounters into Alive / Boxed / Dead
  const { alive, boxed, dead } = useMemo(() => {
    const a: Array<{ mapKey: string; label: string; regionId: string; rec: typeof activeRun.encounters[string] }> = [];
    const b: typeof a = [];
    const d: typeof a = [];

    for (const [mapKey, rec] of Object.entries(activeRun.encounters)) {
      if (rec.status !== 'caught') continue;
      const encInfo = core.locationMap.encounters[mapKey];
      const item = {
        mapKey,
        label: encInfo?.subAreaLabel ?? encInfo?.displayName ?? mapKey,
        regionId: encInfo?.regionId ?? '',
        rec,
      };
      const ls = rec.lifeStatus ?? 'alive';
      if (ls === 'dead') d.push(item);
      else if (ls === 'boxed') b.push(item);
      else a.push(item);
    }
    return { alive: a, boxed: b, dead: d };
  }, [activeRun.encounters, core.locationMap.encounters]);

  const encounterRows = useMemo(() => {
    return Object.entries(core.locationMap.encounters)
      .map(([mapKey, info]) => ({
        mapKey,
        info,
        rec: activeRun.encounters[mapKey],
        status: (activeRun.encounters[mapKey]?.status ?? 'pending') as EncounterStatus,
      }))
      .filter((row) => logFilter === 'all' || row.status === logFilter);
  }, [core.locationMap.encounters, activeRun.encounters, logFilter]);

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
              Multi-profile tracker saved locally in your browser. Active difficulty:{' '}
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
                }}
                className="pokenav-btn rounded px-2 py-1 text-[11px]"
              >
                Rename
              </button>
            )}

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

      {/* Alive / Boxed / Dead columns */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {(
          [
            { id: 'alive' as MonLifeStatus, title: 'Team (Alive)', icon: Heart, accent: 'text-[var(--sg-success)]', list: alive },
            { id: 'boxed' as MonLifeStatus, title: 'Boxed', icon: Box, accent: 'text-[var(--sg-amber-bright)]', list: boxed },
            { id: 'dead' as MonLifeStatus, title: 'Graveyard (Dead)', icon: Skull, accent: 'text-[var(--sg-danger)]', list: dead },
          ] as const
        ).map((col) => {
          const Icon = col.icon;
          return (
            <div key={col.id} className="pokenav-panel rounded-lg p-3.5">
              <h2 className={`mb-2.5 inline-flex items-center gap-1.5 font-pixel text-[11px] uppercase tracking-wider ${col.accent}`}>
                <Icon className="h-3.5 w-3.5" /> {col.title} ({col.list.length})
              </h2>
              {col.list.length === 0 ? (
                <PanelEmpty title="None yet" description="Mark encounters Caught in any Route Drawer." />
              ) : (
                <ul className="flex flex-col gap-2">
                  {col.list.map(({ mapKey, label, regionId, rec }) => {
                    const sp = rec.speciesConstant ? resolveSpecies(core, rec.speciesConstant) : null;
                    return (
                      <li
                        key={mapKey}
                        className="flex flex-col gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <PokemonSprite src={sp?.sprite} alt={sp?.name ?? label} size={36} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {sp ? (
                                <a
                                  href={pokemonHref(sp.slug)}
                                  className="truncate text-xs font-bold text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)] hover:underline"
                                >
                                  {rec.nickname ? `${rec.nickname} (${sp.name})` : sp.name}
                                </a>
                              ) : (
                                <span className="truncate text-xs font-bold text-[var(--sg-text)]">
                                  {rec.nickname || 'Unknown species'}
                                </span>
                              )}
                            </div>
                            <a
                              href={regionId ? mapHref(regionId, mapKey, 'encounters') : '#/map'}
                              className="inline-flex items-center gap-1 text-[10px] text-[var(--sg-muted)] hover:text-[var(--sg-teal)]"
                            >
                              <MapPin className="h-2.5 w-2.5" /> {label}
                            </a>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          {(['alive', 'boxed', 'dead'] as MonLifeStatus[]).map((ls) => (
                            <button
                              key={ls}
                              type="button"
                              onClick={() => setEncounter(mapKey, { lifeStatus: ls })}
                              className={`flex-1 rounded border py-0.5 text-[10px] font-semibold capitalize ${
                                (rec.lifeStatus ?? 'alive') === ls
                                  ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                                  : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                              }`}
                            >
                              {ls}
                            </button>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      {/* Encounter Log */}
      <section className="pokenav-panel rounded-lg p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
            Route Encounter Log ({encounterRows.length})
          </h2>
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

        <div className="max-h-[420px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[var(--sg-surface)]">
              <tr className="border-b border-[var(--sg-border)] text-[10px] uppercase text-[var(--sg-muted)]">
                <th className="py-1.5 pr-3">Area</th>
                <th className="py-1.5 pr-3">Status</th>
                <th className="py-1.5 pr-3">Species / Nickname</th>
                <th className="py-1.5 text-right">Map</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sg-border)]/60">
              {encounterRows.map(({ mapKey, info, rec, status }) => {
                const sp = rec?.speciesConstant ? resolveSpecies(core, rec.speciesConstant) : null;
                return (
                  <tr key={mapKey} className="hover:bg-[var(--sg-surface-hover)]/40">
                    <td className="py-1.5 pr-3 font-medium text-[var(--sg-text)]">
                      {info.subAreaLabel}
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
                    <td className="py-1.5 text-right">
                      <a
                        href={mapHref(info.regionId, mapKey, 'encounters')}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sg-teal)] hover:underline"
                      >
                        Open →
                      </a>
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
