import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Sparkles,
  Swords,
} from 'lucide-react';
import { spriteUrl } from '../lib/assets';
import {
  type AtlasCoreData,
  loadGuidesData,
  loadPreEvolutions,
  loadSpeciesDetail,
  resolveAbility,
  resolveItem,
  resolveMove,
  resolveSpecies,
} from '../lib/data';
import {
  FORM_OBTAIN_INFO,
  type FormObtainInfo,
  parseMegaGuideForms,
} from '../lib/form-changes';
import {
  STAT_LABELS,
  formatLevelRange,
  formatMethodLabel,
  formatSpread,
  prettifyConstant,
  statBarColor,
} from '../lib/format';
import { useNuzlocke } from '../lib/nuzlocke';
import { buildHref, mapHref, pokemonHref } from '../lib/router';
import { SPECIAL_ENCOUNTERS_BY_SPECIES } from '../lib/special-encounters';
import { useUi } from '../lib/ui-state';
import { type PreEvolutionEntry, type SpeciesDetail, type SpeciesHeldItem } from '../lib/types';
import { CategoryBadge, DupesBadge, ItemIcon, PanelEmpty, PokemonSprite, TypeBadge } from './Badges';

type LearnsetTab = 'levelUp' | 'tmhm' | 'eggMoves' | 'tutors';

export function SpeciesDetailView({
  core,
  slug,
}: {
  core: AtlasCoreData;
  slug: string;
}) {
  const { openEntity, difficulty } = useUi();
  const { activeRun, toggleSpeciesCaught, isDupeSpecies } = useNuzlocke();

  const species = core.speciesBySlug.get(slug) ?? null;
  const [detail, setDetail] = useState<SpeciesDetail | null>(null);
  const [megaForms, setMegaForms] = useState<Map<string, FormObtainInfo> | null>(null);
  const [preEvoMap, setPreEvoMap] = useState<Record<string, PreEvolutionEntry[]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shiny, setShiny] = useState(false);
  const [learnTab, setLearnTab] = useState<LearnsetTab>('levelUp');

  useEffect(() => {
    let active = true;
    loadGuidesData()
      .then((guides) => {
        if (!active) return;
        const megaDoc = guides.find((g) => g.slug === 'megaevolutions');
        if (megaDoc?.content) {
          setMegaForms(parseMegaGuideForms(megaDoc.content));
        }
      })
      .catch(() => {
        // Non-fatal; static FORM_OBTAIN_INFO entries still display
      });
    loadPreEvolutions()
      .then((data) => {
        if (active) setPreEvoMap(data);
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setShiny(false);
    setLearnTab('levelUp');
    if (!species) {
      setLoading(false);
      setError(`Species "${slug}" not found.`);
      return;
    }
    setLoading(true);
    setError(null);
    loadSpeciesDetail(species.slug)
      .then((d) => {
        if (active) setDetail(d);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load species details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [species, slug]);

  const formInfo = useMemo<FormObtainInfo | null>(() => {
    if (!species) return null;
    return FORM_OBTAIN_INFO[species.slug] ?? megaForms?.get(species.slug) ?? null;
  }, [species, megaForms]);

  const preEvos = useMemo<PreEvolutionEntry[]>(() => {
    if (!species || !preEvoMap) return [];
    return preEvoMap[species.slug] ?? [];
  }, [species, preEvoMap]);

  const specialPreEvos = useMemo<PreEvolutionEntry[]>(() => {
    return preEvos.filter((e) => e.isSpecial);
  }, [preEvos]);

  const forms = useMemo(() => {
    if (!species) return [];
    return core.speciesByDex.get(species.dex) ?? [species];
  }, [core.speciesByDex, species]);

  const reverse = species ? core.reverseSpecies.species[species.constant] : null;
  const isCaught = species ? Boolean(activeRun.caughtSpecies[species.constant]) : false;
  const isDupe = species ? isDupeSpecies(species.constant, core.reverseSpecies) : false;

  // Group trainer appearances respecting active difficulty
  const trainerApps = useMemo(() => {
    if (!reverse) return [];
    const seen = new Set<string>();
    const list = reverse.trainers.filter((t) => t.difficulty === difficulty);
    const source = list.length > 0 ? list : reverse.trainers;
    return source.filter((t) => {
      if (seen.has(t.key)) return false;
      seen.add(t.key);
      return true;
    });
  }, [reverse, difficulty]);

  // Previous / next dex navigation
  const { prevSpecies, nextSpecies } = useMemo(() => {
    if (!species) return { prevSpecies: null, nextSpecies: null };
    const dexes = Array.from(core.speciesByDex.keys()).sort((a, b) => a - b);
    const idx = dexes.indexOf(species.dex);
    const prev = idx > 0 ? core.speciesByDex.get(dexes[idx - 1]!)?.[0] ?? null : null;
    const next = idx >= 0 && idx < dexes.length - 1 ? core.speciesByDex.get(dexes[idx + 1]!)?.[0] ?? null : null;
    return { prevSpecies: prev, nextSpecies: next };
  }, [core.speciesByDex, species]);

  if (!species) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <PanelEmpty
          title="Pokémon not found"
          description={error ?? `No entry matches "${slug}".`}
        />
        <div className="mt-4 text-center">
          <a href="#/pokedex" className="text-xs font-semibold text-[var(--sg-amber-bright)] hover:underline">
            ← Back to Pokédex
          </a>
        </div>
      </div>
    );
  }

  const activeSprite = shiny && detail?.shinySprite ? detail.shinySprite : species.sprite;
  const evYieldText = detail ? formatSpread(detail.evYield) : '';

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Breadcrumb + Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[var(--sg-muted)]">
          <a href="#/map" className="hover:text-[var(--sg-amber-bright)]">Map</a>
          <span>/</span>
          <a href="#/pokedex" className="hover:text-[var(--sg-amber-bright)]">Pokédex</a>
          <span>/</span>
          <span className="font-semibold text-[var(--sg-text)]">{species.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {prevSpecies && (
            <a
              href={pokemonHref(prevSpecies.slug)}
              className="pokenav-btn inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px]"
            >
              <ArrowLeft className="h-3 w-3" /> #{prevSpecies.dex} {prevSpecies.name}
            </a>
          )}
          {nextSpecies && (
            <a
              href={pokemonHref(nextSpecies.slug)}
              className="pokenav-btn inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px]"
            >
              #{nextSpecies.dex} {nextSpecies.name} <ArrowRight className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Form Switcher */}
      {forms.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {forms.map((f) => (
            <a
              key={f.constant}
              href={pokemonHref(f.slug)}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                f.constant === species.constant
                  ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                  : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-text-secondary)] hover:bg-[var(--sg-surface-hover)]'
              }`}
            >
              <PokemonSprite src={f.sprite} alt={f.name} size={22} />
              {f.formLabel || f.name}
            </a>
          ))}
        </div>
      )}

      {/* Bulbapedia-style two-column layout (Infobox right on desktop) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        {/* RIGHT INFOBOX (first on mobile) */}
        <aside className="pokenav-panel order-1 flex flex-col gap-3 rounded-lg p-4 lg:order-2 lg:sticky lg:top-[76px] lg:self-start">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--sg-border)] pb-2.5">
            <div>
              <div className="font-mono-data text-[11px] text-[var(--sg-muted)]">
                Dex #{String(species.dex).padStart(3, '0')}
              </div>
              <h1 className="text-xl font-bold leading-tight text-[var(--sg-amber-bright)]">
                {species.name}
              </h1>
              {species.formLabel && (
                <div className="text-[11px] text-[var(--sg-teal)]">{species.formLabel}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleSpeciesCaught(species.constant)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                isCaught
                  ? 'border-[var(--sg-success)] bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
                  : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:border-[var(--sg-success)] hover:text-[var(--sg-success)]'
              }`}
              title="Toggle caught status for Oak's Pokédex checklist"
            >
              <Check className="h-3 w-3" />
              {isCaught ? 'Caught' : 'Mark'}
            </button>
          </div>

          {/* Sprite Showcase + Shiny Toggle */}
          <div className="relative flex items-center justify-center rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] py-5">
            <PokemonSprite src={activeSprite} alt={species.name} size={112} />
            {detail?.shinySprite && (
              <button
                type="button"
                onClick={() => setShiny((s) => !s)}
                className={`absolute right-2 top-2 inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                  shiny
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                    : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                }`}
                title="Toggle Shiny sprite"
              >
                <img
                  src={spriteUrl('sprites/ui/shiny.png') ?? ''}
                  alt="Shiny"
                  className="pixelated h-3.5 w-3.5"
                />
                {shiny ? 'Shiny' : 'Normal'}
              </button>
            )}
            {isDupe && (
              <div className="absolute left-2 top-2">
                <DupesBadge />
              </div>
            )}
          </div>

          {/* Types & Categories */}
          <div className="flex flex-wrap items-center gap-1.5">
            {species.types.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
            {species.categories.map((cat) => (
              <span
                key={cat}
                className="rounded border border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-1.5 py-0.5 text-[10px] font-semibold capitalize text-[var(--sg-text-secondary)]"
              >
                {cat}
              </span>
            ))}
          </div>

          {/* Abilities */}
          <div className="rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2.5 text-xs">
            <h2 className="mb-1.5 font-pixel text-[10px] uppercase tracking-wider text-[var(--sg-muted)]">
              Abilities
            </h2>
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap gap-1">
                {species.regularAbilities.map((abConst) => {
                  const ab = resolveAbility(core, abConst);
                  return (
                    <button
                      key={abConst}
                      type="button"
                      onClick={() => openEntity({ kind: 'ability', key: abConst })}
                      className="rounded bg-[var(--sg-teal-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--sg-teal)] hover:underline"
                    >
                      {ab?.name ?? prettifyConstant(abConst, 'ABILITY_')}
                    </button>
                  );
                })}
                {species.hiddenAbilities.map((abConst) => {
                  const ab = resolveAbility(core, abConst);
                  return (
                    <button
                      key={`ha-${abConst}`}
                      type="button"
                      onClick={() => openEntity({ kind: 'ability', key: abConst })}
                      className="rounded border border-[var(--sg-info)]/40 bg-[var(--sg-info-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--sg-info)] hover:underline"
                      title="Hidden Ability"
                    >
                      {ab?.name ?? prettifyConstant(abConst, 'ABILITY_')} (HA)
                    </button>
                  );
                })}
              </div>

              {species.innates.length > 0 && (
                <div className="border-t border-[var(--sg-border)]/70 pt-1.5">
                  <div className="mb-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-[var(--sg-amber-bright)]">
                    <Sparkles className="h-3 w-3" /> Soul Gold Innates
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {species.innates.map((abConst, idx) => {
                      const ab = resolveAbility(core, abConst);
                      const unlockLv = [75, 85, 95][idx];
                      return (
                        <button
                          key={`inn-${abConst}-${idx}`}
                          type="button"
                          onClick={() => openEntity({ kind: 'ability', key: abConst })}
                          title={unlockLv ? `Unlocks at Lv ${unlockLv}` : 'Innate ability'}
                          className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-amber)]/35 bg-[var(--sg-amber-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--sg-amber-bright)] hover:border-[var(--sg-amber)]"
                        >
                          <span>{ab?.name ?? prettifyConstant(abConst, 'ABILITY_')}</span>
                          {unlockLv && (
                            <span className="rounded bg-[var(--sg-surface)]/80 px-1 py-0 font-mono-data text-[9px] text-[var(--sg-muted)]">
                              Lv {unlockLv}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Infobox meta grid */}
          {detail && (
            <dl className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2">
                <dt className="text-[9px] uppercase text-[var(--sg-muted)]">EV Yield</dt>
                <dd className="mt-0.5 font-mono-data text-[var(--sg-text)]">{evYieldText || '—'}</dd>
              </div>
              <div className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2">
                <dt className="text-[9px] uppercase text-[var(--sg-muted)]">Egg Groups</dt>
                <dd className="mt-0.5 text-[var(--sg-text)]">
                  {detail.eggGroups.length > 0
                    ? detail.eggGroups.map((g) => prettifyConstant(g, 'EGG_GROUP_')).join(', ')
                    : '—'}
                </dd>
              </div>
              {detail.heldItems.length > 0 && (
                <div className="col-span-2 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2">
                  <dt className="text-[9px] uppercase text-[var(--sg-muted)]">Wild Held Items</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {detail.heldItems.map((h, i) => {
                      const label =
                        typeof h === 'string'
                          ? prettifyConstant(h, 'ITEM_')
                          : h.itemName ?? h.name ?? (h.item ? prettifyConstant(h.item, 'ITEM_') : 'Item');
                      const rate = typeof h === 'object' ? h.chance ?? h.rate : undefined;
                      const constant = typeof h === 'string' ? h : (h as SpeciesHeldItem).item ?? '';
                      const item = resolveItem(core, constant || label);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => item && openEntity({ kind: 'item', key: item.constant })}
                          className="rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-1.5 py-0.5 text-[10px] hover:border-[var(--sg-amber)]"
                        >
                          {label}
                          {rate != null ? ` (${rate}%)` : ''}
                        </button>
                      );
                    })}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </aside>

        {/* MAIN ARTICLE COLUMN */}
        <div className="order-2 flex flex-col gap-4 lg:order-1">
          {/* How to Obtain Alternate Form / Mega Evolution */}
          {formInfo && (() => {
            const baseSp = formInfo.baseSlug ? core.speciesBySlug.get(formInfo.baseSlug) ?? null : null;
            const reqItem = formInfo.itemConstant
              ? core.itemByConstant.get(formInfo.itemConstant) ?? null
              : formInfo.itemName
                ? resolveItem(core, formInfo.itemName)
                : null;
            const reqMove = formInfo.moveName ? resolveMove(core, formInfo.moveName) : null;
            return (
              <section className="pokenav-panel rounded-lg border border-[var(--sg-amber)]/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="inline-flex items-center gap-1.5 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                      <Sparkles className="h-3.5 w-3.5" /> How to Obtain
                    </h2>
                    <span className="rounded border border-[var(--sg-amber)]/45 bg-[var(--sg-amber-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sg-amber-bright)]">
                      {formInfo.badge}
                    </span>
                  </div>
                  {baseSp && (
                    <a
                      href={pokemonHref(baseSp.slug)}
                      className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--sg-text)] hover:border-[var(--sg-amber)] hover:text-[var(--sg-amber-bright)]"
                    >
                      <ArrowLeft className="h-3 w-3 text-[var(--sg-muted)]" />
                      <PokemonSprite src={baseSp.sprite} alt={baseSp.name} size={20} />
                      <span>{formInfo.baseLabel ?? baseSp.name}</span>
                    </a>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[var(--sg-text-secondary)]">
                  {formInfo.method}
                </p>

                {(reqItem || reqMove || formInfo.guideSlug) && (
                  <div className="mt-3 flex flex-col gap-2">
                    {reqItem && (
                      <div className="flex flex-col gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openEntity({ kind: 'item', key: reqItem.constant })}
                            className="inline-flex items-center gap-2 font-bold text-[var(--sg-amber-bright)] hover:underline"
                          >
                            <ItemIcon src={reqItem.itemIcon} alt={reqItem.name} size={24} />
                            <span>{reqItem.name}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEntity({ kind: 'item', key: reqItem.constant })}
                            className="text-[10px] font-semibold text-[var(--sg-teal)] hover:underline"
                          >
                            Item details →
                          </button>
                        </div>

                        {reqItem.locations.length > 0 && (
                          <ul className="flex flex-col gap-1 border-t border-[var(--sg-border)]/70 pt-2">
                            {reqItem.locations.map((loc, idx) => {
                              const mapped = core.locationMap.items.mapped[loc.map];
                              return (
                                <li
                                  key={`${loc.map}-${idx}`}
                                  className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                                >
                                  {mapped ? (
                                    <a
                                      href={mapHref(mapped.regionId, null, 'items')}
                                      className="inline-flex items-center gap-1 font-medium text-[var(--sg-teal)] hover:underline"
                                    >
                                      <MapPin className="h-3 w-3 shrink-0" />
                                      <span>{loc.map}</span>
                                    </a>
                                  ) : (
                                    <span className="font-medium text-[var(--sg-text)]">{loc.map}</span>
                                  )}
                                  {loc.source && (
                                    <span className="text-[10px] text-[var(--sg-muted)]">
                                      {loc.source}
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {reqMove && (
                        <button
                          type="button"
                          onClick={() => openEntity({ kind: 'move', key: reqMove.constant })}
                          className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-teal)]/50 bg-[var(--sg-teal-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sg-teal)] hover:border-[var(--sg-teal)]"
                        >
                          <span>Move: {reqMove.name}</span>
                        </button>
                      )}
                      {formInfo.guideSlug && (
                        <a
                          href={buildHref('guides', null, {
                            doc: formInfo.guideSlug,
                            section: formInfo.guideSection,
                          })}
                          className="ml-auto text-[11px] font-semibold text-[var(--sg-teal)] hover:underline"
                        >
                          Guide →
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </section>
            );
          })()}

          {/* How to Obtain via Special Evolution (directly on the evolved Pokémon's page!) */}
          {!formInfo && specialPreEvos.length > 0 && (
            <section className="pokenav-panel rounded-lg border border-[var(--sg-amber)]/50 p-4">
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <h2 className="inline-flex items-center gap-1.5 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                  <Sparkles className="h-3.5 w-3.5" /> How to Obtain
                </h2>
                <span className="rounded border border-[var(--sg-amber)]/45 bg-[var(--sg-amber-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--sg-amber-bright)]">
                  Special Evolution
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {specialPreEvos.map((evo, idx) => {
                  const fromSp =
                    core.speciesBySlug.get(evo.fromSlug) ??
                    (evo.fromConstant ? resolveSpecies(core, evo.fromConstant) : null);

                  // Resolve item from itemName OR "Holding <Item>" inside conditions
                  const conds = evo.conditions ?? [];
                  const holdingMatch = conds
                    .map((c) => c.match(/^Holding\s+(.+)$/i)?.[1]?.trim())
                    .find(Boolean);
                  const reqItemName = evo.itemName || holdingMatch || '';
                  const reqItem = reqItemName ? resolveItem(core, reqItemName) : null;

                  // Resolve move from "Knows <Move>" or "Use <Move> N Times"
                  const moveNameMatch = conds
                    .map(
                      (c) =>
                        c.match(/^Knows\s+(.+)$/i)?.[1]?.trim() ??
                        c.match(/^Use\s+(.+?)\s+\d+\s+Times?$/i)?.[1]?.trim()
                    )
                    .find((m) => m && !/type\s+move/i.test(m));
                  const reqMove = moveNameMatch ? resolveMove(core, moveNameMatch) : null;

                  // Resolve location from "In <Area>"
                  const locNameMatch = conds
                    .map((c) => c.match(/^In\s+(.+)$/i)?.[1]?.trim())
                    .find(Boolean);
                  const mappedRegion = locNameMatch
                    ? (() => {
                        const lower = locNameMatch.toLowerCase();
                        return (
                          [...core.mapRegions.regions, ...core.mapRegions.offMap].find(
                            (r) =>
                              lower.includes(r.name.toLowerCase()) ||
                              r.name.toLowerCase().includes(lower)
                          ) ?? null
                        );
                      })()
                    : null;

                  return (
                    <div
                      key={`${evo.fromSlug}-${idx}`}
                      className="flex flex-col gap-2 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                            Evolves from
                          </span>
                          {fromSp ? (
                            <a
                              href={pokemonHref(fromSp.slug)}
                              className="inline-flex items-center gap-1.5 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--sg-text)] hover:border-[var(--sg-amber)] hover:text-[var(--sg-amber-bright)]"
                            >
                              <PokemonSprite src={fromSp.sprite} alt={fromSp.name} size={20} />
                              <span>{fromSp.name}</span>
                            </a>
                          ) : (
                            <span className="font-semibold text-[var(--sg-text)]">
                              {evo.fromName}
                            </span>
                          )}
                        </div>
                        <span className="rounded bg-[var(--sg-surface)] px-2 py-0.5 font-mono-data text-[10px] text-[var(--sg-amber-bright)]">
                          {evo.label || prettifyConstant(evo.method, 'EVO_')}
                        </span>
                      </div>

                      {(reqItem || reqMove || mappedRegion) && (
                        <div className="flex flex-col gap-1.5 border-t border-[var(--sg-border)]/70 pt-2">
                          {reqItem && (
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEntity({ kind: 'item', key: reqItem.constant })}
                                  className="inline-flex items-center gap-1.5 font-bold text-[var(--sg-amber-bright)] hover:underline"
                                >
                                  <ItemIcon src={reqItem.itemIcon} alt={reqItem.name} size={20} />
                                  <span>{reqItem.name}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEntity({ kind: 'item', key: reqItem.constant })}
                                  className="text-[10px] font-semibold text-[var(--sg-teal)] hover:underline"
                                >
                                  Item details →
                                </button>
                              </div>
                              {reqItem.locations.length > 0 && (
                                <ul className="flex flex-col gap-0.5 pl-1">
                                  {reqItem.locations.slice(0, 5).map((loc, li) => {
                                    const mapped = core.locationMap.items.mapped[loc.map];
                                    return (
                                      <li
                                        key={`${loc.map}-${li}`}
                                        className="flex flex-wrap items-center justify-between gap-2 text-[10px]"
                                      >
                                        {mapped ? (
                                          <a
                                            href={mapHref(mapped.regionId, null, 'items')}
                                            className="inline-flex items-center gap-1 font-medium text-[var(--sg-teal)] hover:underline"
                                          >
                                            <MapPin className="h-2.5 w-2.5 shrink-0" />
                                            <span>{loc.map}</span>
                                          </a>
                                        ) : (
                                          <span className="text-[var(--sg-text-secondary)]">{loc.map}</span>
                                        )}
                                        {loc.source && (
                                          <span className="text-[var(--sg-muted)]">{loc.source}</span>
                                        )}
                                      </li>
                                    );
                                  })}
                                  {reqItem.locations.length > 5 && (
                                    <li className="text-[10px] text-[var(--sg-muted)]">
                                      +{reqItem.locations.length - 5} more (see Item details)
                                    </li>
                                  )}
                                </ul>
                              )}
                            </div>
                          )}

                          {(reqMove || mappedRegion) && (
                            <div className="flex flex-wrap items-center gap-2">
                              {reqMove && (
                                <button
                                  type="button"
                                  onClick={() => openEntity({ kind: 'move', key: reqMove.constant })}
                                  className="inline-flex items-center gap-1 rounded border border-[var(--sg-teal)]/50 bg-[var(--sg-teal-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sg-teal)] hover:border-[var(--sg-teal)]"
                                >
                                  Move: {reqMove.name}
                                </button>
                              )}
                              {mappedRegion && (
                                <a
                                  href={mapHref(mappedRegion.id, null, 'encounters')}
                                  className="inline-flex items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sg-teal)] hover:border-[var(--sg-amber)]"
                                >
                                  <MapPin className="h-3 w-3" /> {locNameMatch}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Base Stats */}
          <section className="pokenav-panel rounded-lg p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                Base Stats
              </h2>
              <span className="font-mono-data text-xs font-bold text-[var(--sg-teal)]">
                BST {species.bst}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {STAT_LABELS.map((s) => {
                const value = species.stats[s.key];
                const pct = Math.min((value / 255) * 100, 100);
                return (
                  <div key={s.key} className="grid grid-cols-[64px_42px_1fr] items-center gap-2 text-xs">
                    <span className="text-[var(--sg-muted)]">{s.label}</span>
                    <span className="text-right font-mono-data font-bold text-[var(--sg-text)]">
                      {value}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[var(--sg-bg-subtle)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: statBarColor(value),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Evolutions (includes backward Evolves From links!) */}
          {(preEvos.length > 0 || (detail && detail.evolutions.length > 0)) && (
            <section className="pokenav-panel rounded-lg p-4">
              <h2 className="mb-3 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                Evolutions
              </h2>
              <div className="flex flex-wrap gap-2">
                {preEvos.map((evo, i) => {
                  const fromSp =
                    core.speciesBySlug.get(evo.fromSlug) ??
                    (evo.fromConstant ? resolveSpecies(core, evo.fromConstant) : null);
                  return (
                    <a
                      key={`pre-${evo.fromSlug}-${i}`}
                      href={fromSp ? pokemonHref(fromSp.slug) : undefined}
                      className="flex items-center gap-2.5 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-2 hover:border-[var(--sg-amber)] hover:bg-[var(--sg-surface-hover)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 text-[var(--sg-teal)]" />
                      <PokemonSprite src={fromSp?.sprite} alt={fromSp?.name ?? evo.fromName} size={36} />
                      <div>
                        <div className="text-xs font-semibold text-[var(--sg-text)]">
                          From {fromSp?.name ?? evo.fromName}
                        </div>
                        <div className="text-[10px] text-[var(--sg-muted)]">
                          {evo.label || prettifyConstant(evo.method, 'EVO_')}
                        </div>
                      </div>
                    </a>
                  );
                })}
                {detail &&
                  detail.evolutions.map((evo, i) => {
                    const target = resolveSpecies(core, evo.target);
                    return (
                      <a
                        key={`${evo.target}-${i}`}
                        href={target ? pokemonHref(target.slug) : undefined}
                        className="flex items-center gap-2.5 rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-2 hover:border-[var(--sg-amber)] hover:bg-[var(--sg-surface-hover)]"
                      >
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--sg-amber)]" />
                        <PokemonSprite src={target?.sprite} alt={target?.name ?? evo.target} size={36} />
                        <div>
                          <div className="text-xs font-semibold text-[var(--sg-text)]">
                            {target?.name ?? prettifyConstant(evo.target, 'SPECIES_')}
                          </div>
                          <div className="text-[10px] text-[var(--sg-muted)]">
                            {evo.label || prettifyConstant(evo.method, 'EVO_')}
                            {evo.itemName ? ` · ${evo.itemName}` : ''}
                          </div>
                        </div>
                      </a>
                    );
                  })}
              </div>
            </section>
          )}

          {/* Locations & Acquisition Paths (linked directly to Region Map!) */}
          <section className="pokenav-panel rounded-lg p-4">
            <h2 className="mb-3 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
              Locations &amp; Wild Encounters
            </h2>
            {(() => {
              const specialEntries = SPECIAL_ENCOUNTERS_BY_SPECIES.get(species.constant) ?? [];
              const hasWild = Boolean(reverse && reverse.encounters.length > 0);
              const hasSpecial = specialEntries.length > 0;
              if (!hasWild && !hasSpecial) {
                return (
                  <p className="text-xs text-[var(--sg-muted)]">
                    No wild or static map encounters recorded.
                  </p>
                );
              }
              return (
                <>
                  {hasWild && reverse && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--sg-border)] text-[10px] uppercase text-[var(--sg-muted)]">
                            <th className="py-1.5 pr-3">Location</th>
                            <th className="py-1.5 pr-3">Method</th>
                            <th className="py-1.5 pr-3">Time</th>
                            <th className="py-1.5 pr-3">Level</th>
                            <th className="py-1.5 text-right">Odds</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--sg-border)]/60">
                          {reverse.encounters.map((enc, idx) => {
                            const info = core.locationMap.encounters[enc.map];
                            const region = core.regionById.get(enc.regionId);
                            return (
                              <tr key={`${enc.map}-${enc.method}-${enc.time}-${idx}`} className="hover:bg-[var(--sg-surface-hover)]/40">
                                <td className="py-1.5 pr-3">
                                  <a
                                    href={mapHref(enc.regionId, enc.map, 'encounters')}
                                    className="inline-flex items-center gap-1 font-semibold text-[var(--sg-teal)] hover:underline"
                                  >
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    <span>{info?.subAreaLabel ?? region?.name ?? enc.map}</span>
                                  </a>
                                </td>
                                <td className="py-1.5 pr-3 text-[var(--sg-text-secondary)]">
                                  {enc.rod ?? formatMethodLabel(enc.method)}
                                </td>
                                <td className="py-1.5 pr-3 text-[var(--sg-muted)]">{enc.time || 'Any'}</td>
                                <td className="py-1.5 pr-3 font-mono-data text-[var(--sg-text-secondary)]">
                                  {formatLevelRange(enc.minLevel, enc.maxLevel)}
                                </td>
                                <td className="py-1.5 text-right font-mono-data font-semibold text-[var(--sg-amber-bright)]">
                                  {enc.rate}%
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {hasSpecial && (
                    <div className={hasWild ? 'mt-3 border-t border-[var(--sg-border)] pt-3' : ''}>
                      <h3 className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase text-[var(--sg-amber-bright)]">
                        <Sparkles className="h-3 w-3" /> Static &amp; Special
                      </h3>
                      <ul className="flex flex-col gap-1.5">
                        {specialEntries.map((se) => {
                          const reg = core.regionById.get(se.regionId);
                          return (
                            <li
                              key={se.id}
                              className="flex flex-col gap-1 rounded-md border border-[var(--sg-amber)]/35 bg-[var(--sg-amber-soft)]/50 px-3 py-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={mapHref(se.regionId, null, 'encounters')}
                                  className="inline-flex items-center gap-1 font-semibold text-[var(--sg-teal)] hover:underline"
                                >
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  <span>{reg?.name ?? se.regionId}</span>
                                </a>
                                <span className="text-[var(--sg-muted)]">·</span>
                                <span className="font-medium text-[var(--sg-text)]">{se.label}</span>
                                <span className="ml-auto rounded bg-[var(--sg-surface)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--sg-amber-bright)]">
                                  {se.kind}
                                </span>
                              </div>
                              <p className="text-[11px] leading-snug text-[var(--sg-text-secondary)]">
                                {se.condition}{' '}
                                <a
                                  href={buildHref('guides', null, {
                                    doc: se.guideSlug,
                                    section: se.guideSection,
                                  })}
                                  className="font-semibold text-[var(--sg-teal)] underline"
                                >
                                  Guide →
                                </a>
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </>
              );
            })()}

            {/* Extra non-wild locations from species-details (Gachapon, Gifts, etc.) */}
            {detail && detail.locations.filter((l) => l.rate == null).length > 0 && (
              <div className="mt-3 border-t border-[var(--sg-border)] pt-3">
                <h3 className="mb-1.5 text-[10px] font-semibold uppercase text-[var(--sg-muted)]">
                  Other Sources
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {detail.locations
                    .filter((l) => l.rate == null)
                    .map((loc, idx) => (
                      <li
                        key={idx}
                        className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[11px] text-[var(--sg-text-secondary)]"
                      >
                        <strong className="text-[var(--sg-text)]">{loc.name}</strong> · {loc.method}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {/* Learnsets */}
          <section className="pokenav-panel rounded-lg p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                Learnset
              </h2>
              {detail && (
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'levelUp', label: 'Level-Up', count: detail.levelUp.length },
                      { id: 'tmhm', label: 'TM/HM', count: detail.tmhm.length },
                      { id: 'eggMoves', label: 'Egg', count: detail.eggMoves.length },
                      { id: 'tutors', label: 'Tutor', count: detail.tutors.length },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setLearnTab(t.id)}
                      className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        learnTab === t.id
                          ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                          : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
                      }`}
                    >
                      {t.label} ({t.count})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <p className="text-xs text-[var(--sg-muted)]">Loading learnset…</p>
            ) : error ? (
              <p className="text-xs text-[var(--sg-danger)]">{error}</p>
            ) : detail ? (
              <LearnsetTable
                core={core}
                tab={learnTab}
                detail={detail}
                onOpenMove={(moveKey) => openEntity({ kind: 'move', key: moveKey })}
                onOpenMachine={(slugKey) => openEntity({ kind: 'machine', key: slugKey })}
              />
            ) : null}
          </section>

          {/* Trainer Appearances */}
          {trainerApps.length > 0 && (
            <section className="pokenav-panel rounded-lg p-4">
              <h2 className="mb-3 inline-flex items-center gap-1.5 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                <Swords className="h-3.5 w-3.5" /> Trainer Appearances ({trainerApps.length})
              </h2>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {trainerApps.map((app) => {
                  const tr = core.trainerByKey.get(app.key);
                  return (
                    <a
                      key={app.key}
                      href={mapHref(app.regionId, null, 'trainers')}
                      className="flex items-center justify-between gap-2 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2.5 py-2 text-xs hover:border-[var(--sg-amber)]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--sg-text)]">
                          {tr?.displayName ?? app.constant}
                        </div>
                        <div className="truncate text-[10px] text-[var(--sg-muted)]">
                          {app.location}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono-data text-[11px] font-bold text-[var(--sg-amber-bright)]">
                        Lv {app.level}
                      </span>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function LearnsetTable({
  core,
  tab,
  detail,
  onOpenMove,
  onOpenMachine,
}: {
  core: AtlasCoreData;
  tab: LearnsetTab;
  detail: SpeciesDetail;
  onOpenMove: (moveConstant: string) => void;
  onOpenMachine: (machineSlug: string) => void;
}) {
  const rows =
    tab === 'levelUp'
      ? detail.levelUp.map((e) => ({ extra: e.level === 0 ? 'Evo' : String(e.level), moveConst: e.move }))
      : tab === 'tmhm'
        ? detail.tmhm.map((m) => ({ extra: core.machineByMove.get(m)?.label ?? 'TM', moveConst: m }))
        : tab === 'eggMoves'
          ? detail.eggMoves.map((m) => ({ extra: 'Egg', moveConst: m }))
          : detail.tutors.map((m) => ({ extra: 'Tutor', moveConst: m }));

  if (rows.length === 0) {
    return <p className="text-xs text-[var(--sg-muted)]">No moves in this category.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--sg-border)] text-[10px] uppercase text-[var(--sg-muted)]">
            <th className="py-1.5 pr-2">{tab === 'levelUp' ? 'Lv' : tab === 'tmhm' ? 'TM' : 'Src'}</th>
            <th className="py-1.5 pr-2">Move</th>
            <th className="py-1.5 pr-2">Type</th>
            <th className="py-1.5 pr-2">Cat</th>
            <th className="py-1.5 pr-2 text-right">Pow</th>
            <th className="py-1.5 pr-2 text-right">Acc</th>
            <th className="py-1.5 text-right">PP</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--sg-border)]/60">
          {rows.map((r, idx) => {
            const mv = resolveMove(core, r.moveConst);
            const mc = tab === 'tmhm' ? core.machineByMove.get(r.moveConst) : null;
            return (
              <tr
                key={`${r.moveConst}-${idx}`}
                className="cursor-pointer hover:bg-[var(--sg-surface-hover)]/50"
                onClick={() => (mc ? onOpenMachine(mc.slug) : onOpenMove(mv?.constant ?? r.moveConst))}
              >
                <td className="py-1.5 pr-2 font-mono-data text-[11px] font-semibold text-[var(--sg-amber-bright)]">
                  {r.extra}
                </td>
                <td className="py-1.5 pr-2 font-semibold text-[var(--sg-text)]">
                  {mv?.name ?? prettifyConstant(r.moveConst, 'MOVE_')}
                </td>
                <td className="py-1.5 pr-2">{mv && <TypeBadge type={mv.type} compact />}</td>
                <td className="py-1.5 pr-2">{mv && <CategoryBadge category={mv.category} />}</td>
                <td className="py-1.5 pr-2 text-right font-mono-data text-[var(--sg-text-secondary)]">
                  {mv && mv.power > 0 ? mv.power : '—'}
                </td>
                <td className="py-1.5 pr-2 text-right font-mono-data text-[var(--sg-text-secondary)]">
                  {mv && mv.accuracy > 0 ? `${mv.accuracy}%` : '—'}
                </td>
                <td className="py-1.5 text-right font-mono-data text-[var(--sg-muted)]">
                  {mv?.pp ?? '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
