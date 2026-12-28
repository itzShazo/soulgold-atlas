import { Component, type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Disc3,
  Heart,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Trophy,
} from 'lucide-react';
import { type AtlasCoreData, loadCoreData } from './lib/data';
import { computeActiveLevelCap, useNuzlocke } from './lib/nuzlocke';
import { type PageName, buildHref, navigate, useRoute } from './lib/router';
import { useUi } from './lib/ui-state';
import { CommandPalette } from './components/CommandPalette';
import { EntityDetailDrawer } from './components/EntityDetailDrawer';
import { NuzlockeManagerView } from './components/NuzlockeManagerView';
import { RegionMapView } from './components/RegionMapView';
import { SpeciesDetailView } from './components/SpeciesDetailView';
import { VersionBadge } from './components/VersionBadge';
import { GuidesView } from './components/GuidesView';
import {
  AbilitiesView,
  FrontierView,
  ItemsView,
  MachinesView,
  MovesView,
  PokedexView,
  TrainersView,
} from './components/ReferenceViews';

class AtlasErrorBoundary extends Component<
  { resetKey?: string; children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err?.message || 'Unexpected error.' };
  }

  componentDidUpdate(prevProps: { resetKey?: string }) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="pokenav-panel rounded-lg border border-[var(--sg-danger)]/50 p-4 text-center text-xs">
          <div className="font-pixel text-[11px] uppercase text-[var(--sg-danger)]">
            Panel Error
          </div>
          <p className="mt-1.5 text-[var(--sg-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="pokenav-btn mt-3 rounded px-3 py-1 text-[11px] font-semibold"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS: ReadonlyArray<{ id: PageName; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'map', label: 'Map', icon: Compass },
  { id: 'pokedex', label: 'Pokédex', icon: BookOpen },
  { id: 'moves', label: 'Moves', icon: Swords },
  { id: 'abilities', label: 'Abilities', icon: Sparkles },
  { id: 'items', label: 'Items', icon: Backpack },
  { id: 'machines', label: 'TMs', icon: Disc3 },
  { id: 'trainers', label: 'Trainers', icon: Swords },
  { id: 'frontier', label: 'Frontier', icon: Trophy },
  { id: 'guides', label: 'Guides', icon: BookOpen },
  { id: 'nuzlocke', label: 'Nuzlocke', icon: Heart },
];

export default function App() {
  const route = useRoute();
  const { theme, toggleTheme, difficulty, setSearchOpen, entityDrawer } = useUi();
  const { activeRun } = useNuzlocke();

  const [core, setCore] = useState<AtlasCoreData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCoreData()
      .then(setCore)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load atlas data.'));
  }, []);

  const selectedRegionId = route.page === 'map' ? route.query.get('region') : null;
  const selectedSubMap = route.page === 'map' ? route.query.get('sub') : null;
  const selectedTab = route.page === 'map' ? (route.query.get('tab') as 'encounters' | 'trainers' | 'items' | null) : null;

  const levelCap = useMemo(() => {
    if (!core) return null;
    return computeActiveLevelCap(core.gymCaps, activeRun, difficulty);
  }, [core, activeRun, difficulty]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sg-bg)] text-[var(--sg-text)]">
      {/* Sticky PokéNav Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[var(--sg-border-strong)] bg-[var(--sg-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
          {/* Brand + Version */}
          <div className="flex items-center gap-2.5">
            <a href="#/map" className="flex items-center gap-2 group">
              <span className="flex h-7 w-7 items-center justify-center rounded border border-[var(--sg-amber)] bg-[var(--sg-bg)] shadow-inner">
                <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="none" stroke="#e7b14a" strokeWidth="2.2" />
                  <path d="M3 12h18" stroke="#e7b14a" strokeWidth="2" />
                  <circle cx="12" cy="12" r="3" fill="#0d1e24" stroke="#f6d586" strokeWidth="2" />
                </svg>
              </span>
              <span className="font-pixel text-xs font-bold uppercase tracking-wider text-[var(--sg-amber-bright)] group-hover:text-[var(--sg-amber)] sm:text-sm">
                Soulgold Atlas
              </span>
            </a>
            {core && <VersionBadge localVersion={core.version.latestVersion} />}
          </div>

          {/* Utility Cluster */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="pokenav-btn inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs text-[var(--sg-muted)] hover:text-[var(--sg-text)]"
              title="Global Search (Cmd/Ctrl + K)"
            >
              <Search className="h-3.5 w-3.5 text-[var(--sg-amber)]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-1 font-mono-data text-[9px] md:inline">
                ⌘K
              </kbd>
            </button>

            {levelCap && (
              <a
                href="#/nuzlocke"
                className="hidden items-center gap-1 rounded border border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] px-2 py-1 text-[11px] text-[var(--sg-text-secondary)] hover:border-[var(--sg-amber)] lg:inline-flex"
                title={`Active run: ${activeRun.name}`}
              >
                <Shield className="h-3 w-3 text-[var(--sg-amber)]" />
                <span className="max-w-[90px] truncate font-medium">{activeRun.name}</span>
                <span className="font-mono-data font-bold text-[var(--sg-amber-bright)]">
                  Lv {levelCap.level}
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="pokenav-btn rounded p-1.5 text-[var(--sg-amber-bright)]"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'warm retro light' : 'dark PokéNav'} theme`}
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <nav
          className="mx-auto flex max-w-[1800px] items-center gap-1 overflow-x-auto border-t border-[var(--sg-border)]/70 px-3 py-1 sm:px-5"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              route.page === item.id || (item.id === 'pokedex' && route.page === 'pokemon');
            return (
              <a
                key={item.id}
                href={buildHref(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)] ring-1 ring-inset ring-[var(--sg-amber)]/50'
                    : 'text-[var(--sg-muted)] hover:bg-[var(--sg-surface-hover)] hover:text-[var(--sg-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </a>
            );
          })}
        </nav>
      </header>

      {/* Main Docked Workspace — panels slide side-by-side into free space on desktop */}
      <main className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col gap-3 px-3 py-3 lg:flex-row lg:items-start sm:px-5">
        <div className="min-w-0 flex-1">
          {error ? (
            <div className="mx-auto my-12 max-w-lg rounded-lg border border-[var(--sg-danger)]/50 bg-[var(--sg-danger-soft)] p-6 text-center">
              <h1 className="font-pixel text-sm uppercase text-[var(--sg-danger)]">
                Failed to load Atlas data
              </h1>
              <p className="mt-2 text-xs text-[var(--sg-text-secondary)]">{error}</p>
            </div>
          ) : !core ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--sg-border)] border-t-[var(--sg-amber)]" />
              <p className="font-pixel text-xs uppercase tracking-wider text-[var(--sg-amber-bright)]">
                Booting PokéNav Atlas…
              </p>
            </div>
          ) : (
            <AtlasErrorBoundary resetKey={`${route.page}:${route.param ?? ''}`}>
              {route.page === 'map' && (
                <RegionMapView
                  core={core}
                  selectedRegionId={selectedRegionId}
                  selectedSubMap={selectedSubMap}
                  selectedTab={selectedTab}
                  onSelectRegion={(regionId) => {
                    if (regionId === selectedRegionId) return;
                    navigate('map', null, { region: regionId });
                  }}
                  onCloseRegion={() => navigate('map', null, undefined, true)}
                />
              )}
              {route.page === 'pokemon' && (
                <SpeciesDetailView core={core} slug={route.param ?? 'bulbasaur'} />
              )}
              {route.page === 'pokedex' && <PokedexView core={core} />}
              {route.page === 'moves' && <MovesView core={core} />}
              {route.page === 'abilities' && <AbilitiesView core={core} />}
              {route.page === 'items' && <ItemsView core={core} />}
              {route.page === 'machines' && <MachinesView core={core} />}
              {route.page === 'trainers' && <TrainersView core={core} />}
              {route.page === 'frontier' && <FrontierView core={core} />}
              {route.page === 'guides' && <GuidesView core={core} />}
              {route.page === 'nuzlocke' && <NuzlockeManagerView core={core} />}
            </AtlasErrorBoundary>
          )}
        </div>

        {/* Docked Entity Detail Panel slides into free space beside open view */}
        {core && (
          <AtlasErrorBoundary
            resetKey={entityDrawer ? `${entityDrawer.kind}:${entityDrawer.key}` : ''}
          >
            <EntityDetailDrawer core={core} />
          </AtlasErrorBoundary>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-6 border-t border-[var(--sg-border)] bg-[var(--sg-surface)]/60 px-4 py-3 text-center text-[11px] text-[var(--sg-muted)]">
        Data &amp; sprites synced from{' '}
        <a
          href="https://github.com/Eemeliri/soulgold"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[var(--sg-teal)] hover:underline"
        >
          eemeliri/soulgold
        </a>{' '}
        ({core?.version.latestVersion ?? 'v1.2.1'}) · Local Nuzlocke saves stored in your browser
      </footer>

      {core && <CommandPalette core={core} />}
    </div>
  );
}
