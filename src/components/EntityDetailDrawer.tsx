import { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Sparkles, X } from 'lucide-react';
import {
  type AtlasCoreData,
  loadAbilityUsage,
  loadMoveLearners,
  resolveSpecies,
} from '../lib/data';
import { formatPocket } from '../lib/format';
import { buildHref, mapHref, pokemonHref } from '../lib/router';
import { useUi } from '../lib/ui-state';
import { type AbilityUsageEntry, type MoveLearnersData } from '../lib/types';
import { CategoryBadge, ItemIcon, PokemonSprite, TypeBadge } from './Badges';

export function EntityDetailDrawer({ core }: { core: AtlasCoreData }) {
  const { entityDrawer, closeEntity, openEntity } = useUi();
  const [moveLearners, setMoveLearners] = useState<MoveLearnersData | null>(null);
  const [abilityUsage, setAbilityUsage] = useState<AbilityUsageEntry | null>(null);
  const [learnerTab, setLearnerTab] = useState<'levelUp' | 'tmhm' | 'eggMoves' | 'tutors'>('levelUp');
  const [loadingExtra, setLoadingExtra] = useState(false);

  useEffect(() => {
    let active = true;
    setMoveLearners(null);
    setAbilityUsage(null);
    setLearnerTab('levelUp');

    if (!entityDrawer) return;

    if (entityDrawer.kind === 'move' || entityDrawer.kind === 'machine') {
      const move =
        entityDrawer.kind === 'move'
          ? core.moveByConstant.get(entityDrawer.key) ?? core.moveBySlug.get(entityDrawer.key)
          : (() => {
              const mc = core.machineBySlug.get(entityDrawer.key);
              return mc ? core.moveByConstant.get(mc.move) : null;
            })();
      if (move?.slug) {
        setLoadingExtra(true);
        loadMoveLearners(move.slug)
          .then((data) => {
            if (!active) return;
            setMoveLearners(data);
            if (data.levelUp?.length) setLearnerTab('levelUp');
            else if (data.tmhm?.length) setLearnerTab('tmhm');
            else if (data.eggMoves?.length) setLearnerTab('eggMoves');
            else if (data.tutors?.length) setLearnerTab('tutors');
          })
          .catch(() => {
            if (active) setMoveLearners(null);
          })
          .finally(() => {
            if (active) setLoadingExtra(false);
          });
      }
    } else if (entityDrawer.kind === 'ability') {
      setLoadingExtra(true);
      loadAbilityUsage()
        .then((all) => {
          if (!active) return;
          setAbilityUsage(all[entityDrawer.key] ?? null);
        })
        .catch(() => {
          if (active) setAbilityUsage(null);
        })
        .finally(() => {
          if (active) setLoadingExtra(false);
        });
    }

    return () => {
      active = false;
    };
  }, [entityDrawer, core]);

  if (!entityDrawer) return null;

  const move =
    entityDrawer.kind === 'move'
      ? core.moveByConstant.get(entityDrawer.key) ?? core.moveBySlug.get(entityDrawer.key)
      : null;
  const machine =
    entityDrawer.kind === 'machine'
      ? core.machineBySlug.get(entityDrawer.key) ?? core.machineByMove.get(entityDrawer.key)
      : move
        ? core.machineByMove.get(move.constant) ?? null
        : null;
  const ability =
    entityDrawer.kind === 'ability'
      ? core.abilityByConstant.get(entityDrawer.key) ?? core.abilityBySlug.get(entityDrawer.key)
      : null;
  const item =
    entityDrawer.kind === 'item'
      ? core.itemByConstant.get(entityDrawer.key) ?? core.itemBySlug.get(entityDrawer.key)
      : null;

  const effectiveMove = move ?? (machine ? core.moveByConstant.get(machine.move) ?? null : null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end lg:sticky lg:top-[98px] lg:z-20 lg:block lg:w-[340px] xl:w-[370px] lg:shrink-0 lg:self-start"
      role="region"
      aria-label={`${effectiveMove?.name ?? ability?.name ?? item?.name ?? entityDrawer.key} details`}
    >
      {/* Mobile backdrop only — desktop docks into free space beside already-open panels */}
      <button
        type="button"
        onClick={closeEntity}
        className="absolute inset-0 bg-[var(--sg-backdrop)] lg:hidden"
        aria-label="Close detail panel"
      />
      <aside className="pokenav-panel animate-drawer-in relative z-10 flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-xl lg:h-[calc(100vh-114px)] lg:max-h-none lg:rounded-xl">
        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-4 py-3">
          <div className="min-w-0">
            <span className="font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-teal)]">
              {entityDrawer.kind === 'machine'
                ? machine?.label ?? 'TM/HM'
                : entityDrawer.kind}
            </span>
            <h3 className="mt-0.5 truncate text-base font-bold text-[var(--sg-amber-bright)]">
              {effectiveMove?.name ?? ability?.name ?? item?.name ?? entityDrawer.key}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeEntity}
            className="pokenav-btn rounded p-1.5 text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
            aria-label="Close detail drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 text-xs">
          {/* MOVE / MACHINE */}
          {(entityDrawer.kind === 'move' || entityDrawer.kind === 'machine') && effectiveMove && (
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <TypeBadge type={effectiveMove.type} />
                <CategoryBadge category={effectiveMove.category} />
                {machine && (
                  <span className="rounded border border-[var(--sg-amber)]/50 bg-[var(--sg-amber-soft)] px-2 py-0.5 font-mono-data text-[10px] font-bold text-[var(--sg-amber-bright)]">
                    {machine.label}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2.5 text-center font-mono-data">
                <div>
                  <div className="text-[9px] uppercase text-[var(--sg-muted)]">Pow</div>
                  <div className="text-sm font-bold text-[var(--sg-text)]">
                    {effectiveMove.power > 0 ? effectiveMove.power : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-[var(--sg-muted)]">Acc</div>
                  <div className="text-sm font-bold text-[var(--sg-text)]">
                    {effectiveMove.accuracy > 0 ? `${effectiveMove.accuracy}%` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-[var(--sg-muted)]">PP</div>
                  <div className="text-sm font-bold text-[var(--sg-text)]">{effectiveMove.pp}</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-[var(--sg-muted)]">Prio</div>
                  <div className="text-sm font-bold text-[var(--sg-text)]">
                    {effectiveMove.priority > 0 ? `+${effectiveMove.priority}` : effectiveMove.priority}
                  </div>
                </div>
              </div>

              <p className="leading-relaxed text-[var(--sg-text-secondary)]">
                {effectiveMove.description || 'No description provided.'}
              </p>

              {effectiveMove.abilityBoosts && effectiveMove.abilityBoosts.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] uppercase text-[var(--sg-muted)]">Boosted by:</span>
                  {effectiveMove.abilityBoosts.map((boost) => {
                    const ab = core.abilityByConstant.get(boost.ability);
                    return (
                      <button
                        key={boost.ability}
                        type="button"
                        onClick={() => openEntity({ kind: 'ability', key: boost.ability })}
                        className="rounded bg-[var(--sg-teal-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--sg-teal)] hover:underline"
                      >
                        {ab?.name ?? boost.ability.replace(/^ABILITY_/, '').replace(/_/g, ' ')}
                        {boost.percent ? ` (+${boost.percent}%)` : ''}
                      </button>
                    );
                  })}
                </div>
              )}

              {machine && machine.locations.length > 0 && (
                <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-surface)] p-2.5">
                  <h4 className="mb-1.5 font-pixel text-[10px] uppercase text-[var(--sg-amber-bright)]">
                    {machine.label} Locations
                  </h4>
                  <ul className="flex flex-col gap-1">
                    {machine.locations.map((loc, idx) => {
                      const mapped = core.locationMap.items.mapped[loc.map];
                      return (
                        <li key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                          {mapped ? (
                            <a
                              href={mapHref(mapped.regionId, null, 'items')}
                              onClick={closeEntity}
                              className="inline-flex items-center gap-1 font-medium text-[var(--sg-teal)] hover:underline"
                            >
                              <MapPin className="h-3 w-3" /> {loc.map}
                            </a>
                          ) : (
                            <span>{loc.map}</span>
                          )}
                          <span className="text-[var(--sg-muted)]">{loc.source}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Learners */}
              <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-surface)]">
                <div className="flex items-center justify-between border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-1.5">
                  <span className="font-pixel text-[10px] uppercase text-[var(--sg-text)]">
                    Pokémon Learners
                  </span>
                  {loadingExtra && <span className="text-[10px] text-[var(--sg-muted)]">Loading…</span>}
                </div>
                {moveLearners && (
                  <>
                    <div className="flex flex-wrap gap-1 border-b border-[var(--sg-border)] p-1.5">
                      {(
                        [
                          { id: 'levelUp', label: 'Level' },
                          { id: 'tmhm', label: 'TM/HM' },
                          { id: 'eggMoves', label: 'Egg' },
                          { id: 'tutors', label: 'Tutor' },
                        ] as const
                      ).map((t) => {
                        const cnt = moveLearners[t.id]?.length ?? 0;
                        if (cnt === 0) return null;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setLearnerTab(t.id)}
                            className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                              learnerTab === t.id
                                ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                                : 'text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                            }`}
                          >
                            {t.label} ({cnt})
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid max-h-[260px] grid-cols-2 gap-1 overflow-y-auto p-2">
                      {(moveLearners[learnerTab] ?? []).slice(0, 120).map((spConst) => {
                        const sp = resolveSpecies(core, spConst);
                        if (!sp) return null;
                        return (
                          <a
                            key={spConst}
                            href={pokemonHref(sp.slug)}
                            onClick={closeEntity}
                            className="flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-1 hover:border-[var(--sg-amber)]"
                          >
                            <PokemonSprite src={sp.sprite} alt={sp.name} size={24} />
                            <span className="truncate text-[11px] font-medium text-[var(--sg-text)]">
                              {sp.name}
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ABILITY */}
          {entityDrawer.kind === 'ability' && ability && (
            <div className="flex flex-col gap-3.5">
              <p className="leading-relaxed text-[var(--sg-text-secondary)]">
                {ability.description || 'No description provided.'}
              </p>

              {ability.usageCounts && (
                <div className="flex gap-2 font-mono-data text-[11px]">
                  <span className="rounded bg-[var(--sg-teal-soft)] px-2 py-1 text-[var(--sg-teal)]">
                    Regular/Hidden: {ability.usageCounts.base}
                  </span>
                  <span className="rounded bg-[var(--sg-amber-soft)] px-2 py-1 text-[var(--sg-amber-bright)]">
                    Innate: {ability.usageCounts.innate}
                  </span>
                </div>
              )}

              {loadingExtra && <p className="text-[var(--sg-muted)]">Loading Pokémon list…</p>}

              {abilityUsage && abilityUsage.base.length > 0 && (
                <div>
                  <h4 className="mb-1.5 font-pixel text-[10px] uppercase text-[var(--sg-teal)]">
                    Regular / Hidden ({abilityUsage.base.length})
                  </h4>
                  <div className="grid max-h-[240px] grid-cols-2 gap-1 overflow-y-auto">
                    {abilityUsage.base.map((entry) => {
                      const sp = resolveSpecies(core, entry.species);
                      if (!sp) return null;
                      return (
                        <a
                          key={entry.species}
                          href={pokemonHref(sp.slug)}
                          onClick={closeEntity}
                          className="flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-1 hover:border-[var(--sg-teal)]"
                        >
                          <PokemonSprite src={entry.sprite ?? sp.sprite} alt={sp.name} size={24} />
                          <span className="truncate text-[11px]">{sp.name}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {abilityUsage && abilityUsage.innate.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <h4 className="inline-flex items-center gap-1 font-pixel text-[10px] uppercase text-[var(--sg-amber-bright)]">
                      <Sparkles className="h-3 w-3" /> Innate ({abilityUsage.innate.length})
                    </h4>
                    <span className="font-mono-data text-[9px] text-[var(--sg-muted)]">
                      Lv 75 / 85 / 95
                    </span>
                  </div>
                  <div className="grid max-h-[240px] grid-cols-2 gap-1 overflow-y-auto">
                    {abilityUsage.innate.map((entry) => {
                      const sp = resolveSpecies(core, entry.species);
                      if (!sp) return null;
                      return (
                        <a
                          key={entry.species}
                          href={pokemonHref(sp.slug)}
                          onClick={closeEntity}
                          className="flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1.5 py-1 hover:border-[var(--sg-amber)]"
                        >
                          <PokemonSprite src={entry.sprite ?? sp.sprite} alt={sp.name} size={24} />
                          <span className="truncate text-[11px]">{sp.name}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {!loadingExtra &&
                abilityUsage &&
                abilityUsage.base.length === 0 &&
                abilityUsage.innate.length === 0 && (
                  <p className="text-[var(--sg-muted)]">No Pokémon recorded with this ability.</p>
                )}
            </div>
          )}

          {/* ITEM */}
          {entityDrawer.kind === 'item' && item && (
            <div className="flex flex-col gap-3.5">
              <div className="flex items-center gap-3 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3">
                <ItemIcon src={item.itemIcon} alt={item.name} size={36} />
                <div>
                  <div className="font-mono-data text-[10px] uppercase text-[var(--sg-teal)]">
                    {formatPocket(item.pocket)}
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[var(--sg-text-secondary)]">
                    {item.description || 'No description provided.'}
                  </p>
                </div>
              </div>

              {item.locations.length > 0 ? (
                <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-surface)] p-2.5">
                  <h4 className="mb-1.5 font-pixel text-[10px] uppercase text-[var(--sg-amber-bright)]">
                    Locations ({item.locations.length})
                  </h4>
                  <ul className="flex flex-col gap-1.5">
                    {item.locations.map((loc, idx) => {
                      const mapped = core.locationMap.items.mapped[loc.map];
                      return (
                        <li key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                          {mapped ? (
                            <a
                              href={mapHref(mapped.regionId, null, 'items')}
                              onClick={closeEntity}
                              className="inline-flex items-center gap-1 font-medium text-[var(--sg-teal)] hover:underline"
                            >
                              <MapPin className="h-3 w-3" /> {loc.map}
                            </a>
                          ) : (
                            <span className="text-[var(--sg-text)]">{loc.map}</span>
                          )}
                          <span className="text-[var(--sg-muted)]">{loc.source}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <p className="text-[var(--sg-muted)]">No overworld locations recorded.</p>
              )}
            </div>
          )}
        </div>

        {/* Direct jump to full Atlas tab */}
        {(() => {
          const target =
            entityDrawer.kind === 'item' && item
              ? { page: 'items' as const, label: 'Open in Items tab', q: item.name }
              : entityDrawer.kind === 'move' && effectiveMove
                ? { page: 'moves' as const, label: 'Open in Moves tab', q: effectiveMove.name }
                : entityDrawer.kind === 'ability' && ability
                  ? { page: 'abilities' as const, label: 'Open in Abilities tab', q: ability.name }
                  : entityDrawer.kind === 'machine' && machine
                    ? { page: 'machines' as const, label: 'Open in TMs tab', q: machine.label }
                    : null;
          if (!target) return null;
          return (
            <footer className="border-t border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-4 py-2">
              <a
                href={buildHref(target.page, null, { q: target.q })}
                onClick={closeEntity}
                className="inline-flex w-full items-center justify-between rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-1.5 text-[11px] font-semibold text-[var(--sg-teal)] transition-colors hover:border-[var(--sg-teal)] hover:bg-[var(--sg-teal-soft)]"
              >
                <span>{target.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </footer>
          );
        })()}
      </aside>
    </div>
  );
}
