import { useEffect, useState } from 'react';
import { baseUrl, dataUrl, mapUrl } from './lib/assets.ts';
import type {
  GymCapsData,
  LocationMapData,
  MapRegionsData,
  ReverseSpeciesIndexData,
  VersionInfo,
} from './lib/types.ts';

interface PhaseZeroSnapshot {
  version: VersionInfo;
  mapRegions: MapRegionsData;
  locationMap: LocationMapData;
  gymCaps: GymCapsData;
  reverseIndex: ReverseSpeciesIndexData;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url} (${response.status})`);
  }
  return (await response.json()) as T;
}

export default function App() {
  const [snapshot, setSnapshot] = useState<PhaseZeroSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchJson<VersionInfo>(`${baseUrl()}version.json`),
      fetchJson<MapRegionsData>(dataUrl('map-regions.json')),
      fetchJson<LocationMapData>(dataUrl('location-map.json')),
      fetchJson<GymCapsData>(dataUrl('gym-caps.json')),
      fetchJson<ReverseSpeciesIndexData>(dataUrl('reverse-species-index.json')),
    ])
      .then(([version, mapRegions, locationMap, gymCaps, reverseIndex]) => {
        if (!cancelled) {
          setSnapshot({ version, mapRegions, locationMap, gymCaps, reverseIndex });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const totalCells = snapshot
    ? snapshot.mapRegions.regions.reduce((sum, r) => sum + r.cells.length, 0)
    : 0;
  const totalTrainers = snapshot
    ? Object.values(snapshot.locationMap.trainers).reduce(
        (sum, entry) => sum + entry.trainerCount,
        0,
      )
    : 0;
  const totalEncounterLinks = snapshot
    ? Object.values(snapshot.reverseIndex.species).reduce(
        (sum, entry) => sum + entry.encounters.length,
        0,
      )
    : 0;
  const totalTrainerLinks = snapshot
    ? Object.values(snapshot.reverseIndex.species).reduce(
        (sum, entry) => sum + entry.trainers.length,
        0,
      )
    : 0;

  return (
    <div className="min-h-screen bg-[var(--sg-bg)] text-[var(--sg-text)]">
      <header className="border-b border-[var(--sg-border)] bg-[var(--sg-surface)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--sg-border-strong)] bg-[var(--sg-bg)] text-sm font-bold text-[var(--sg-amber)]"
              aria-hidden="true"
            >
              SG
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[var(--sg-text)]">
                Soulgold Atlas
              </h1>
              <p className="text-xs text-[var(--sg-muted)]">
                Phase 0 &mdash; Data Pipeline &amp; Asset Verification Shell
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span className="rounded border border-[var(--sg-border-strong)] bg-[var(--sg-bg)] px-2.5 py-1 text-[var(--sg-muted)]">
              Upstream{' '}
              <strong className="font-semibold text-[var(--sg-amber)]">
                {snapshot ? snapshot.version.latestVersion : 'loading…'}
              </strong>
            </span>
            <span
              className={
                error
                  ? 'rounded border border-[var(--sg-danger)]/50 bg-[var(--sg-danger)]/10 px-2.5 py-1 font-medium text-[var(--sg-danger)]'
                  : snapshot
                    ? 'rounded border border-[var(--sg-border)] bg-[var(--sg-teal-soft)] px-2.5 py-1 font-medium text-[var(--sg-teal)]'
                    : 'rounded border border-[var(--sg-border)] bg-[var(--sg-bg)] px-2.5 py-1 font-medium text-[var(--sg-muted)]'
              }
            >
              {error ? 'Load Error' : snapshot ? 'Phase 0 Ready' : 'Loading...'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-5 py-6">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-[var(--sg-danger)]/50 bg-[var(--sg-danger)]/10 px-4 py-3 text-sm text-[var(--sg-text)]"
          >
            <strong className="font-semibold text-[var(--sg-danger)]">
              Data load error:
            </strong>{' '}
            {error}
          </div>
        )}

        {!snapshot && !error && (
          <p className="text-sm text-[var(--sg-muted)]">
            Loading synced upstream indexes from{' '}
            <code className="text-[var(--sg-amber-bright)]">{dataUrl('')}</code>…
          </p>
        )}

        {snapshot && (
          <>
            <section
              aria-labelledby="map-preview-heading"
              className="overflow-hidden rounded-lg border border-[var(--sg-border)] bg-[var(--sg-surface)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sg-border)] px-4 py-2.5">
                <h2
                  id="map-preview-heading"
                  className="text-sm font-semibold tracking-wide text-[var(--sg-text)]"
                >
                  Johto Region Map Asset Preview
                </h2>
                <span className="text-xs text-[var(--sg-muted)] tabular-nums">
                  {snapshot.mapRegions.width}&times;{snapshot.mapRegions.height} tiles &middot;{' '}
                  {totalCells} active cells &middot; {snapshot.mapRegions.regions.length} grid
                  sections + {snapshot.mapRegions.offMap.length} off-map
                </span>
              </div>

              <div className="bg-[var(--sg-bg)] p-4">
                <div
                  className="relative mx-auto w-full max-w-3xl overflow-hidden rounded border border-[var(--sg-border-strong)] bg-[#31c6d6]"
                  style={{
                    aspectRatio: `${snapshot.mapRegions.image.crop.w} / ${snapshot.mapRegions.image.crop.h}`,
                  }}
                >
                  <img
                    src={mapUrl(snapshot.mapRegions.image.src)}
                    alt="Soul Gold revealed Johto region map pixel art preview"
                    className="pixelated absolute max-w-none select-none"
                    style={{
                      width: `${(snapshot.mapRegions.image.width / snapshot.mapRegions.image.crop.w) * 100}%`,
                      height: `${(snapshot.mapRegions.image.height / snapshot.mapRegions.image.crop.h) * 100}%`,
                      left: `${(-snapshot.mapRegions.image.crop.x / snapshot.mapRegions.image.crop.w) * 100}%`,
                      top: `${(-snapshot.mapRegions.image.crop.y / snapshot.mapRegions.image.crop.h) * 100}%`,
                    }}
                  />
                </div>
                <p className="mt-2.5 text-center text-xs text-[var(--sg-muted)]">
                  Source: <code className="text-[var(--sg-text)]">{snapshot.mapRegions.image.src}</code>{' '}
                  cropped to ({snapshot.mapRegions.image.crop.x},{' '}
                  {snapshot.mapRegions.image.crop.y}, {snapshot.mapRegions.image.crop.w}&times;
                  {snapshot.mapRegions.image.crop.h}) px with{' '}
                  <code className="text-[var(--sg-text)]">image-rendering: pixelated</code>.
                  Interactive tile overlays and route drawers arrive in Phase 1.
                </p>
              </div>
            </section>

            <section
              aria-labelledby="index-summary-heading"
              className="rounded-lg border border-[var(--sg-border)] bg-[var(--sg-surface)]"
            >
              <div className="border-b border-[var(--sg-border)] px-4 py-2.5">
                <h2
                  id="index-summary-heading"
                  className="text-sm font-semibold tracking-wide text-[var(--sg-text)]"
                >
                  Verified Synced Indexes
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--sg-border)] text-xs uppercase tracking-wider text-[var(--sg-muted)]">
                      <th className="px-4 py-2.5 font-medium">Index File</th>
                      <th className="px-4 py-2.5 font-medium">Live Summary</th>
                      <th className="px-4 py-2.5 text-right font-medium">Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sg-border)]/70 tabular-nums">
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--sg-amber-bright)]">
                        map-regions.json
                      </td>
                      <td className="px-4 py-2.5 text-[var(--sg-muted)]">
                        {snapshot.mapRegions.regions.length} grid MAPSEC +{' '}
                        {snapshot.mapRegions.offMap.length} off-map regions ({totalCells} cells)
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {snapshot.mapRegions.regions.length + snapshot.mapRegions.offMap.length}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--sg-amber-bright)]">
                        location-map.json
                      </td>
                      <td className="px-4 py-2.5 text-[var(--sg-muted)]">
                        Encounter maps &middot; {Object.keys(snapshot.locationMap.trainers).length}{' '}
                        trainer locations ({totalTrainers} entries) &middot;{' '}
                        {snapshot.locationMap.duplicates.length} duplicate display names
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {Object.keys(snapshot.locationMap.encounters).length}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--sg-amber-bright)]">
                        location-map.json (items)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--sg-muted)]">
                        Mapped display names ({snapshot.locationMap.items.excludedWildHeldCount} wild
                        held rows excluded, {snapshot.locationMap.items.unmappedGlobal.length}{' '}
                        global/unmapped)
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {Object.keys(snapshot.locationMap.items.mapped).length}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--sg-amber-bright)]">
                        reverse-species-index.json
                      </td>
                      <td className="px-4 py-2.5 text-[var(--sg-muted)]">
                        {totalEncounterLinks} encounter links &middot; {totalTrainerLinks} trainer
                        party links &middot;{' '}
                        {Object.keys(snapshot.reverseIndex.dupesGroups.evoGroups).length} evo /{' '}
                        {Object.keys(snapshot.reverseIndex.dupesGroups.dexGroups).length} dex dupes
                        groups
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {Object.keys(snapshot.reverseIndex.species).length}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--sg-amber-bright)]">
                        gym-caps.json
                      </td>
                      <td className="px-4 py-2.5 text-[var(--sg-muted)]">
                        {snapshot.gymCaps.badges.length} badge slots &middot;{' '}
                        {snapshot.gymCaps.postBadge.length} post-badge/league/final steps &middot;{' '}
                        FAQ soft caps: {snapshot.gymCaps.softCapsFromFaq.join(', ')}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {snapshot.gymCaps.badges.length + snapshot.gymCaps.postBadge.length}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section
              aria-labelledby="caps-heading"
              className="rounded-lg border border-[var(--sg-border)] bg-[var(--sg-surface)]"
            >
              <div className="border-b border-[var(--sg-border)] px-4 py-2.5">
                <h2
                  id="caps-heading"
                  className="text-sm font-semibold tracking-wide text-[var(--sg-text)]"
                >
                  Derived Progression Caps (v{snapshot.gymCaps.sourceVersion.replace(/^v/, '')})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--sg-border)] text-xs uppercase tracking-wider text-[var(--sg-muted)]">
                      <th className="px-4 py-2 font-medium">Badge</th>
                      <th className="px-4 py-2 font-medium">Leader / Tier</th>
                      <th className="px-4 py-2 text-right font-medium">Normal Ace</th>
                      <th className="px-4 py-2 text-right font-medium">Hard Ace</th>
                      <th className="px-4 py-2 text-right font-medium">FAQ Cap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sg-border)]/70 tabular-nums">
                    {snapshot.gymCaps.badges.map((badge) => (
                      <tr key={badge.slot}>
                        <td className="px-4 py-2 text-[var(--sg-muted)]">#{badge.slot}</td>
                        <td className="px-4 py-2 font-medium text-[var(--sg-text)]">
                          {badge.label}
                          {badge.kind === 'scaled' && (
                            <span className="ml-2 text-xs font-normal text-[var(--sg-muted)]">
                              (open order)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-right text-[var(--sg-teal)]">
                          Lv {badge.normalAce}
                        </td>
                        <td className="px-4 py-2 text-right text-[var(--sg-amber)]">
                          Lv {badge.hardAce}
                        </td>
                        <td className="px-4 py-2 text-right text-[var(--sg-muted)]">
                          {badge.faqSoftCap != null ? `Lv ${badge.faqSoftCap}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="mx-auto max-w-5xl border-t border-[var(--sg-border)] px-5 py-4 text-xs text-[var(--sg-muted)]">
        Data, sprites, and region map art sourced from{' '}
        <a
          href="https://github.com/Eemeliri/soulgold"
          className="text-[var(--sg-amber-bright)] underline decoration-[var(--sg-border-strong)] underline-offset-2 hover:text-[var(--sg-amber)]"
          target="_blank"
          rel="noreferrer"
        >
          Eemeliri/soulgold
        </a>
        . Interactive map drawer, Nuzlocke tracker, species wiki, and reference indexes are
        planned for Phases 1&ndash;3.
      </footer>
    </div>
  );
}
