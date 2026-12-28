import { type ReactNode, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bug,
  Crown,
  Gem,
  Gift,
  HelpCircle,
  MapPin,
  Search,
  Sparkles,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import { type AtlasCoreData, loadGuidesData, resolveItem } from '../lib/data';
import { slugify } from '../lib/format';
import {
  type GuideEntityMatch,
  extractGuideToc,
  getGuideLinker,
  preprocessGuideMarkdown,
  tokenizeGuideText,
} from '../lib/guide-linker';
import { buildHref, mapHref, navigate, pokemonHref, useRoute } from '../lib/router';
import { type GuideEntry } from '../lib/types';
import { useUi } from '../lib/ui-state';
import { ItemIcon, PanelEmpty, PokemonSprite } from './Badges';

const GUIDE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  faq: HelpCircle,
  howtoreportbugs: Bug,
  legendaries: Crown,
  'hidden-grottos': Trees,
  'shiny-hunting': Sparkles,
  megaevolutions: Gem,
  'achievement-rewards': Trophy,
  giftmons: Gift,
};

const CATEGORY_ORDER = ['Information', 'Guide', 'Unlocks'];

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    const el = node as { props?: { children?: ReactNode } };
    return extractText(el.props?.children);
  }
  return '';
}

interface MegaGroup {
  stoneName: string;
  stoneSlug: string;
  pairs: Array<{
    baseName: string;
    baseSlug: string;
    megaName: string;
    megaSlug: string;
  }>;
}

function parseMegaGroups(markdown: string): { intro: string; groups: MegaGroup[] } {
  const lines = markdown.split(/\r?\n/);
  const introLines: string[] = [];
  const groups: MegaGroup[] = [];
  let current: MegaGroup | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const stoneMatch = line.match(
      /^##\s+\[([^\]]+)\]\(https:\/\/eemeliri\.github\.io\/soulgold\/items\/([^/?#]+)\/?\)/
    );
    if (stoneMatch?.[1] && stoneMatch[2]) {
      current = {
        stoneName: stoneMatch[1],
        stoneSlug: stoneMatch[2],
        pairs: [],
      };
      groups.push(current);
      continue;
    }

    const pairMatch = line.match(
      /^-\s+\[([^\]]+)\]\(https:\/\/eemeliri\.github\.io\/soulgold\/pokedex\/([^/?#]+)\/?\)\s*->\s*\[([^\]]+)\]\(https:\/\/eemeliri\.github\.io\/soulgold\/pokedex\/([^/?#]+)\/?\)/
    );
    if (pairMatch && current) {
      current.pairs.push({
        baseName: pairMatch[1]!,
        baseSlug: pairMatch[2]!,
        megaName: pairMatch[3]!,
        megaSlug: pairMatch[4]!,
      });
      continue;
    }

    if (!current && line) {
      introLines.push(line);
    }
  }

  return { intro: introLines.join(' '), groups };
}

function renderEntityChip(
  text: string,
  entity: GuideEntityMatch,
  key: string,
  openEntity: (e: { kind: 'move' | 'ability' | 'item' | 'machine'; key: string }) => void,
  onOpenGuide: (slug: string) => void
): ReactNode {
  switch (entity.kind) {
    case 'pokemon':
      return (
        <a
          key={key}
          href={pokemonHref(entity.slug)}
          className="inline font-semibold text-[var(--sg-amber-bright)] underline decoration-[var(--sg-amber)]/35 underline-offset-2 transition-colors hover:decoration-[var(--sg-amber-bright)]"
        >
          {text}
        </a>
      );
    case 'item':
      return (
        <button
          key={key}
          type="button"
          onClick={() => openEntity({ kind: 'item', key: entity.constant })}
          className="mx-0.5 inline-flex cursor-pointer items-center gap-0.5 rounded border border-[var(--sg-amber)]/30 bg-[var(--sg-amber-soft)]/70 px-1 py-px align-baseline text-[0.9em] font-semibold leading-tight text-[var(--sg-amber-bright)] transition-colors hover:border-[var(--sg-amber)] hover:bg-[var(--sg-amber-soft)]"
          title={`View ${entity.name} details`}
        >
          {entity.icon && (
            <ItemIcon
              src={entity.icon}
              alt=""
              size={14}
              className="inline-block shrink-0"
            />
          )}
          <span>{text}</span>
        </button>
      );
    case 'map':
      return (
        <a
          key={key}
          href={mapHref(entity.regionId)}
          className="inline-flex items-center gap-0.5 font-medium text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/35 underline-offset-2 transition-colors hover:decoration-[var(--sg-teal)]"
          title={`Jump to ${entity.name} on Map`}
        >
          <MapPin className="inline h-3 w-3 shrink-0 opacity-80" />
          <span>{text}</span>
        </a>
      );
    case 'move':
      return (
        <button
          key={key}
          type="button"
          onClick={() => openEntity({ kind: 'move', key: entity.constant })}
          className="mx-0.5 inline cursor-pointer rounded border border-[var(--sg-teal)]/35 bg-[var(--sg-teal-soft)]/70 px-1 py-px text-[0.9em] font-semibold text-[var(--sg-teal)] transition-colors hover:border-[var(--sg-teal)]"
          title={`View move: ${entity.name}`}
        >
          {text}
        </button>
      );
    case 'ability':
      return (
        <button
          key={key}
          type="button"
          onClick={() => openEntity({ kind: 'ability', key: entity.constant })}
          className="mx-0.5 inline cursor-pointer rounded border border-[var(--sg-teal)]/35 bg-[var(--sg-teal-soft)]/70 px-1 py-px text-[0.9em] font-semibold text-[var(--sg-teal)] transition-colors hover:border-[var(--sg-teal)]"
          title={`View ability: ${entity.name}`}
        >
          {text}
        </button>
      );
    case 'guide':
      return (
        <button
          key={key}
          type="button"
          onClick={() => onOpenGuide(entity.docSlug)}
          className="cursor-pointer font-medium text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
        >
          {text}
        </button>
      );
    case 'tab':
      return (
        <a
          key={key}
          href={buildHref(entity.page)}
          className="font-semibold text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
        >
          {text}
        </a>
      );
  }
}

export function GuidesView({ core }: { core: AtlasCoreData }) {
  const { openEntity } = useUi();
  const route = useRoute();
  const [guides, setGuides] = useState<GuideEntry[] | null>(null);
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [megaQuery, setMegaQuery] = useState('');
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  const requestedDoc = route.page === 'guides' ? route.query.get('doc') : null;
  const requestedSection = route.page === 'guides' ? route.query.get('section') : null;

  const linker = useMemo(() => getGuideLinker(core), [core]);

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
    if (!lightboxImg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImg(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImg]);

  useEffect(() => {
    if (!guides || !activeSlug || !requestedSection) return;
    const timer = window.setTimeout(() => {
      const target =
        document.getElementById(`guide-${requestedSection}`) ??
        document.getElementById(requestedSection);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [guides, activeSlug, requestedSection]);

  const selectGuide = (slug: string) => {
    setActiveSlug(slug);
    setMegaQuery('');
    navigate('guides', null, { doc: slug }, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentIndex = guides?.findIndex((g) => g.slug === activeSlug) ?? -1;
  const current = currentIndex >= 0 && guides ? guides[currentIndex]! : null;
  const prevGuide = currentIndex > 0 && guides ? guides[currentIndex - 1]! : null;
  const nextGuide =
    guides && currentIndex >= 0 && currentIndex < guides.length - 1 ? guides[currentIndex + 1]! : null;

  const groupedGuides = useMemo(() => {
    if (!guides) return [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? guides.filter(
          (g) =>
            g.title.toLowerCase().includes(q) ||
            g.category.toLowerCase().includes(q) ||
            g.content.toLowerCase().includes(q)
        )
      : guides;

    const map = new Map<string, GuideEntry[]>();
    for (const g of filtered) {
      const arr = map.get(g.category);
      if (arr) arr.push(g);
      else map.set(g.category, [g]);
    }

    return Array.from(map.entries()).sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a[0]);
      const ib = CATEGORY_ORDER.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [guides, searchQuery]);

  const cleanedContent = useMemo(
    () => (current ? preprocessGuideMarkdown(current.content) : ''),
    [current]
  );

  const toc = useMemo(
    () => (current && current.slug !== 'megaevolutions' ? extractGuideToc(cleanedContent) : []),
    [current, cleanedContent]
  );

  const megaData = useMemo(
    () => (current?.slug === 'megaevolutions' ? parseMegaGroups(current.content) : null),
    [current]
  );

  const filteredMegaGroups = useMemo(() => {
    if (!megaData) return [];
    const q = megaQuery.trim().toLowerCase();
    if (!q) return megaData.groups;
    return megaData.groups
      .map((grp) => {
        if (grp.stoneName.toLowerCase().includes(q)) return grp;
        const pairs = grp.pairs.filter(
          (p) =>
            p.baseName.toLowerCase().includes(q) || p.megaName.toLowerCase().includes(q)
        );
        return pairs.length > 0 ? { ...grp, pairs } : null;
      })
      .filter((x): x is MegaGroup => x !== null);
  }, [megaData, megaQuery]);

  const headingCounter = new Map<string, number>();
  const nextHeadingId = (children: ReactNode) => {
    const base = slugify(extractText(children));
    if (!base) return undefined;
    const count = headingCounter.get(base) ?? 0;
    headingCounter.set(base, count + 1);
    return count === 0 ? `guide-${base}` : `guide-${base}-${count}`;
  };

  const linkify = (children: ReactNode, prefix = 'gl'): ReactNode => {
    if (typeof children === 'string') {
      const segments = tokenizeGuideText(children, linker);
      if (segments.length === 1 && !segments[0]!.entity) return children;
      return segments.map((seg, i) =>
        seg.entity
          ? renderEntityChip(seg.text, seg.entity, `${prefix}-${i}`, openEntity, selectGuide)
          : seg.text
      );
    }
    if (Array.isArray(children)) {
      return children.map((child, i) =>
        typeof child === 'string' ? (
          <span key={`${prefix}-s-${i}`}>{linkify(child, `${prefix}-${i}`)}</span>
        ) : (
          child
        )
      );
    }
    return children;
  };

  const CurrentIcon = (current && GUIDE_ICONS[current.slug]) || BookOpen;

  return (
    <div className="mx-auto flex w-full max-w-[1340px] flex-col gap-4 px-3 py-4 sm:px-5">
      {/* Mobile / Tablet Quick Guide Strip */}
      {guides && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
          {guides.map((g) => {
            const Icon = GUIDE_ICONS[g.slug] ?? BookOpen;
            const active = activeSlug === g.slug;
            return (
              <button
                key={g.slug}
                type="button"
                onClick={() => selectGuide(g.slug)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
                    : 'border-[var(--sg-border)] bg-[var(--sg-surface)] text-[var(--sg-text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {g.title}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[270px_1fr]">
        {/* Left Navigation Rail */}
        <aside className="hidden flex-col gap-3 lg:sticky lg:top-[98px] lg:flex lg:max-h-[calc(100vh-114px)] lg:self-start">
          <div className="pokenav-panel flex shrink-0 flex-col overflow-hidden rounded-xl p-3 lg:max-h-[52vh]">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h1 className="flex items-center gap-1.5 font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                <BookOpen className="h-3.5 w-3.5" /> Guides
              </h1>
              {guides && (
                <span className="rounded bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 font-mono-data text-[9px] text-[var(--sg-muted)]">
                  {guides.length}
                </span>
              )}
            </div>

            {/* Filter Guides */}
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sg-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search all guides…"
                className="w-full rounded-md border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] py-1.5 pl-7 pr-6 text-[11px] text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
                  aria-label="Clear guide search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <nav className="flex flex-col gap-3 overflow-y-auto pr-0.5" aria-label="Guides list">
              {groupedGuides.length === 0 && (
                <p className="px-2 py-3 text-center text-[11px] text-[var(--sg-muted)]">
                  No guides match &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
              {groupedGuides.map(([category, list]) => (
                <div key={category} className="flex flex-col gap-1">
                  <div className="px-2 text-[9px] font-bold uppercase tracking-wider text-[var(--sg-muted)]">
                    {category}
                  </div>
                  {list.map((g) => {
                    const Icon = GUIDE_ICONS[g.slug] ?? BookOpen;
                    const active = activeSlug === g.slug;
                    return (
                      <button
                        key={g.slug}
                        type="button"
                        onClick={() => selectGuide(g.slug)}
                        className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                          active
                            ? 'border-[var(--sg-amber)]/60 bg-[var(--sg-amber-soft)] font-semibold text-[var(--sg-amber-bright)]'
                            : 'border-transparent text-[var(--sg-text-secondary)] hover:bg-[var(--sg-surface-hover)] hover:text-[var(--sg-text)]'
                        }`}
                      >
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-[var(--sg-amber-bright)]' : 'text-[var(--sg-muted)]'
                          }`}
                        />
                        <span className="truncate">{g.title}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          {/* Sticky On This Page TOC */}
          {toc.length >= 2 && (
            <div className="pokenav-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl p-3">
              <div className="mb-2 shrink-0 text-[9px] font-bold uppercase tracking-wider text-[var(--sg-teal)]">
                On this page
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pr-1">
                {toc.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const target = document.getElementById(item.id);
                      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`shrink-0 truncate rounded px-2 py-1 text-left transition-colors hover:bg-[var(--sg-surface-hover)] hover:text-[var(--sg-text)] ${
                      item.level === 2
                        ? 'text-[11px] font-semibold text-[var(--sg-text-secondary)]'
                        : 'pl-4 text-[10px] text-[var(--sg-muted)]'
                    }`}
                  >
                    {item.text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Main Guide Content */}
        <article className="pokenav-panel flex min-w-0 flex-col rounded-xl p-4 sm:p-6">
          {error && <PanelEmpty title="Error" description={error} />}
          {!guides && !error && (
            <div className="flex items-center justify-center py-12 text-xs text-[var(--sg-muted)]">
              Loading guides…
            </div>
          )}

          {current && (
            <>
              {/* Article Header */}
              <header className="mb-5 border-b border-[var(--sg-border)] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sg-teal)]/40 bg-[var(--sg-teal-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--sg-teal)]">
                    <CurrentIcon className="h-3 w-3" />
                    {current.category}
                  </span>
                  {/* Subtle Legend for Interactive Links */}
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-[var(--sg-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[var(--sg-amber-bright)]" />
                      Pokémon / Item
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-2.5 w-2.5 text-[var(--sg-teal)]" />
                      Map
                    </span>
                  </div>
                </div>

                <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--sg-amber-bright)]">
                  {current.title}
                </h2>
                {current.summary && (
                  <p className="mt-1 text-xs text-[var(--sg-muted)]">{current.summary}</p>
                )}

                {/* Quick section jump pills (great on mobile & long docs) */}
                {toc.length >= 2 && toc.some((t) => t.level === 2) && (
                  <div className="mt-3 flex flex-wrap gap-1.5 lg:hidden">
                    {toc
                      .filter((t) => t.level === 2)
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            document.getElementById(item.id)?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'start',
                            })
                          }
                          className="rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[10px] font-medium text-[var(--sg-text-secondary)] hover:border-[var(--sg-teal)] hover:text-[var(--sg-teal)]"
                        >
                          {item.text}
                        </button>
                      ))}
                  </div>
                )}
              </header>

              {/* Custom Mega Evolutions Card Grid */}
              {current.slug === 'megaevolutions' && megaData ? (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3 text-xs text-[var(--sg-text-secondary)]">
                    <p className="min-w-[200px] flex-1 leading-relaxed">
                      {linkify(megaData.intro, 'mega-intro')}
                    </p>
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sg-muted)]" />
                      <input
                        type="text"
                        value={megaQuery}
                        onChange={(e) => setMegaQuery(e.target.value)}
                        placeholder="Filter Pokémon or Mega Stone…"
                        className="w-full rounded-md border border-[var(--sg-border)] bg-[var(--sg-surface)] py-1.5 pl-8 pr-6 text-xs text-[var(--sg-text)] placeholder:text-[var(--sg-muted)] focus:border-[var(--sg-amber)] focus:outline-none"
                      />
                      {megaQuery && (
                        <button
                          type="button"
                          onClick={() => setMegaQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
                          aria-label="Clear filter"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredMegaGroups.length === 0 ? (
                    <PanelEmpty
                      title="No matches"
                      description={`No Mega Evolutions match "${megaQuery}".`}
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {filteredMegaGroups.map((grp) => {
                        const stoneItem =
                          core.itemBySlug.get(grp.stoneSlug) ?? resolveItem(core, grp.stoneName);
                        return (
                          <section
                            key={grp.stoneSlug}
                            className="flex flex-col gap-2.5 rounded-lg border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] p-3"
                          >
                            <div className="flex items-center justify-between gap-2 border-b border-[var(--sg-border)]/70 pb-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openEntity({
                                    kind: 'item',
                                    key: stoneItem?.constant ?? grp.stoneSlug,
                                  })
                                }
                                className="inline-flex min-w-0 items-center gap-2 text-left text-sm font-bold text-[var(--sg-amber-bright)] hover:underline"
                              >
                                <ItemIcon
                                  src={stoneItem?.itemIcon}
                                  alt={grp.stoneName}
                                  size={24}
                                />
                                <span className="truncate">{grp.stoneName}</span>
                              </button>
                              <a
                                href={buildHref('items', null, { q: grp.stoneName })}
                                className="shrink-0 text-[10px] font-semibold text-[var(--sg-teal)] hover:underline"
                              >
                                Items →
                              </a>
                            </div>

                            <div className="flex flex-col gap-1.5">
                              {grp.pairs.map((p) => {
                                const baseSp = core.speciesBySlug.get(p.baseSlug);
                                const megaSp = core.speciesBySlug.get(p.megaSlug);
                                return (
                                  <div
                                    key={`${p.baseSlug}-${p.megaSlug}`}
                                    className="flex items-center gap-1.5 rounded-md border border-[var(--sg-border)]/70 bg-[var(--sg-surface)] px-2 py-1.5 text-xs"
                                  >
                                    <a
                                      href={pokemonHref(p.baseSlug)}
                                      className="inline-flex min-w-0 flex-1 items-center gap-1.5 font-medium text-[var(--sg-text)] hover:text-[var(--sg-amber-bright)]"
                                    >
                                      <PokemonSprite
                                        src={baseSp?.sprite}
                                        alt={p.baseName}
                                        size={28}
                                      />
                                      <span className="truncate">{p.baseName}</span>
                                    </a>
                                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--sg-muted)]" />
                                    <a
                                      href={pokemonHref(p.megaSlug)}
                                      className="inline-flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right font-semibold text-[var(--sg-amber-bright)] hover:underline"
                                    >
                                      <span className="truncate">{p.megaName}</span>
                                      <PokemonSprite
                                        src={megaSp?.sprite}
                                        alt={p.megaName}
                                        size={28}
                                      />
                                    </a>
                                  </div>
                                );
                              })}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* Revamped Prose / Structured Markdown Renderer */
                <div className="prose-sg text-[13.5px] leading-relaxed text-[var(--sg-text-secondary)]">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children, ...props }) => (
                        <h2
                          id={nextHeadingId(children)}
                          className="scroll-mt-28 mt-6 mb-3 border-b border-[var(--sg-border)] pb-1.5 text-lg font-bold text-[var(--sg-amber-bright)]"
                          {...props}
                        >
                          {children}
                        </h2>
                      ),
                      h2: ({ children, ...props }) => (
                        <h3
                          id={nextHeadingId(children)}
                          className="scroll-mt-28 mt-7 mb-2.5 flex items-center gap-2 border-b border-[var(--sg-border)] pb-1.5 text-base font-bold text-[var(--sg-text)]"
                          {...props}
                        >
                          <span
                            className="inline-block h-4 w-1 rounded-full bg-[var(--sg-amber)]"
                            aria-hidden="true"
                          />
                          <span>{linkify(children, 'h2')}</span>
                        </h3>
                      ),
                      h3: ({ children, ...props }) => (
                        <h4
                          id={nextHeadingId(children)}
                          className="scroll-mt-28 mt-5 mb-1.5 rounded-md border border-[var(--sg-border)]/70 bg-[var(--sg-bg-subtle)] px-3 py-1.5 text-[13px] font-bold text-[var(--sg-teal)]"
                          {...props}
                        >
                          {linkify(children, 'h3')}
                        </h4>
                      ),
                      h4: ({ children, ...props }) => (
                        <h5
                          id={nextHeadingId(children)}
                          className="scroll-mt-28 mt-4 mb-1 text-[13px] font-bold text-[var(--sg-amber-bright)]"
                          {...props}
                        >
                          {linkify(children, 'h4')}
                        </h5>
                      ),
                      p: ({ children, ...props }) => (
                        <p className="mb-3 leading-relaxed" {...props}>
                          {linkify(children, 'p')}
                        </p>
                      ),
                      ul: (props) => (
                        <ul className="mb-4 list-disc space-y-1.5 pl-5 marker:text-[var(--sg-amber)]" {...props} />
                      ),
                      ol: (props) => (
                        <ol className="mb-4 list-decimal space-y-1.5 pl-5 marker:font-mono-data marker:text-[var(--sg-amber)]" {...props} />
                      ),
                      li: ({ children, ...props }) => (
                        <li className="leading-relaxed" {...props}>
                          {linkify(children, 'li')}
                        </li>
                      ),
                      strong: ({ children, ...props }) => (
                        <strong className="font-semibold text-[var(--sg-text)]" {...props}>
                          {linkify(children, 'strong')}
                        </strong>
                      ),
                      em: ({ children, ...props }) => (
                        <em className="italic" {...props}>
                          {linkify(children, 'em')}
                        </em>
                      ),
                      blockquote: ({ children, ...props }) => (
                        <blockquote
                          className="my-4 rounded-r-md border-l-4 border-[var(--sg-amber)] bg-[var(--sg-amber-soft)]/50 px-4 py-2.5 text-xs text-[var(--sg-text)]"
                          {...props}
                        >
                          {children}
                        </blockquote>
                      ),
                      a: ({ href, children, ...props }) => {
                        // 1. In-page anchor links (FAQ TOC)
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
                              className="cursor-pointer font-medium text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                              {...props}
                            >
                              {children}
                            </a>
                          );
                        }

                        // 2. Rewrite upstream eemeliri.github.io/soulgold/* links to internal routes/drawers
                        if (href) {
                          const pokeMatch = href.match(
                            /^https:\/\/eemeliri\.github\.io\/soulgold\/pokedex\/([^/?#]+)\/?/
                          );
                          if (pokeMatch?.[1]) {
                            return (
                              <a
                                href={pokemonHref(pokeMatch[1])}
                                className="font-semibold text-[var(--sg-amber-bright)] underline decoration-[var(--sg-amber)]/40 hover:decoration-[var(--sg-amber)]"
                                {...props}
                              >
                                {children}
                              </a>
                            );
                          }

                          const itemMatch = href.match(
                            /^https:\/\/eemeliri\.github\.io\/soulgold\/items\/([^/?#]+)\/?/
                          );
                          if (itemMatch?.[1]) {
                            const itemSlug = itemMatch[1];
                            const resolved = core.itemBySlug.get(itemSlug);
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  openEntity({
                                    kind: 'item',
                                    key: resolved?.constant ?? itemSlug,
                                  })
                                }
                                className="mx-0.5 inline-flex cursor-pointer items-center gap-0.5 rounded border border-[var(--sg-amber)]/35 bg-[var(--sg-amber-soft)]/70 px-1 py-px font-semibold text-[var(--sg-amber-bright)] hover:border-[var(--sg-amber)]"
                              >
                                {resolved?.itemIcon && (
                                  <ItemIcon src={resolved.itemIcon} alt="" size={14} />
                                )}
                                <span>{children}</span>
                              </button>
                            );
                          }

                          const guideMatch = href.match(
                            /^https:\/\/eemeliri\.github\.io\/soulgold\/guides\/([^/?#]+)\/?/
                          );
                          if (guideMatch?.[1]) {
                            return (
                              <button
                                type="button"
                                onClick={() => selectGuide(guideMatch[1]!)}
                                className="cursor-pointer font-semibold text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                              >
                                {children}
                              </button>
                            );
                          }
                        }

                        const isSafeExternal = Boolean(href && /^https?:\/\//i.test(href));
                        const isSafeHref = Boolean(
                          href &&
                            (isSafeExternal || href.startsWith('#') || href.startsWith('/'))
                        );

                        return (
                          <a
                            href={isSafeHref ? href : undefined}
                            className="font-medium text-[var(--sg-teal)] underline decoration-[var(--sg-teal)]/40 hover:decoration-[var(--sg-teal)]"
                            target={isSafeExternal ? '_blank' : undefined}
                            rel={isSafeExternal ? 'noopener noreferrer' : undefined}
                            {...props}
                          >
                            {children}
                          </a>
                        );
                      },
                      table: (props) => (
                        <div className="my-4 overflow-x-auto rounded-lg border border-[var(--sg-border)]">
                          <table className="w-full border-collapse text-left text-xs" {...props} />
                        </div>
                      ),
                      th: ({ children, ...props }) => (
                        <th
                          className="border-b border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-3 py-2 font-semibold text-[var(--sg-text)]"
                          {...props}
                        >
                          {linkify(children, 'th')}
                        </th>
                      ),
                      td: ({ children, ...props }) => (
                        <td
                          className="border-t border-[var(--sg-border)]/70 px-3 py-2"
                          {...props}
                        >
                          {linkify(children, 'td')}
                        </td>
                      ),
                      code: (props) => (
                        <code
                          className="rounded border border-[var(--sg-border)]/60 bg-[var(--sg-bg-subtle)] px-1.5 py-0.5 font-mono-data text-[11px] text-[var(--sg-amber-bright)]"
                          {...props}
                        />
                      ),
                      img: ({ src, alt }) => {
                        const resolved =
                          src && !src.startsWith('http') && src.includes('images/')
                            ? `https://eemeliri.github.io/soulgold/guides/${src.replace(/^\.?\//, '')}`
                            : src;
                        const isSafeImg = Boolean(
                          resolved && (/^https?:\/\//i.test(resolved) || resolved.startsWith('/'))
                        );
                        if (!isSafeImg || !resolved) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => setLightboxImg({ src: resolved, alt: alt ?? 'Guide screenshot' })}
                            className="my-2 block overflow-hidden rounded-lg border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] transition-all hover:border-[var(--sg-amber)] hover:shadow-md"
                            title="Click to enlarge"
                          >
                            <img
                              src={resolved}
                              alt={alt ?? ''}
                              loading="lazy"
                              className="max-h-[260px] w-auto max-w-full object-contain"
                            />
                          </button>
                        );
                      },
                    }}
                  >
                    {cleanedContent}
                  </ReactMarkdown>
                </div>
              )}

              {/* Prev / Next Footer */}
              <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sg-border)] pt-4">
                {prevGuide ? (
                  <button
                    type="button"
                    onClick={() => selectGuide(prevGuide.slug)}
                    className="pokenav-btn inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[var(--sg-muted)]" />
                    <span>{prevGuide.title}</span>
                  </button>
                ) : (
                  <span />
                )}
                {nextGuide && (
                  <button
                    type="button"
                    onClick={() => selectGuide(nextGuide.slug)}
                    className="pokenav-btn inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold"
                  >
                    <span>{nextGuide.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--sg-muted)]" />
                  </button>
                )}
              </footer>
            </>
          )}
        </article>
      </div>

      {/* Image Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLightboxImg(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImg.alt}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/60 p-2 text-white hover:bg-black/80"
            aria-label="Close image preview"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImg.src}
            alt={lightboxImg.alt}
            className="max-h-[88vh] max-w-[92vw] rounded-lg border border-white/15 shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
