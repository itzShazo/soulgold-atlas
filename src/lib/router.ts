/**
 * Zero-dependency hash router with typed route parsing & URL builders.
 * Works seamlessly on GitHub Pages subpaths (`/soulgold-atlas/#/map?...`).
 */

import { useEffect, useState } from 'react';

export type PageName =
  | 'map'
  | 'pokemon'
  | 'pokedex'
  | 'moves'
  | 'abilities'
  | 'items'
  | 'machines'
  | 'trainers'
  | 'frontier'
  | 'guides'
  | 'nuzlocke';

export interface RouteState {
  page: PageName;
  param: string | null;
  query: URLSearchParams;
}

const VALID_PAGES = new Set<PageName>([
  'map',
  'pokemon',
  'pokedex',
  'moves',
  'abilities',
  'items',
  'machines',
  'trainers',
  'frontier',
  'guides',
  'nuzlocke',
]);

export function parseHash(hash: string): RouteState {
  const raw = hash.replace(/^#\/?/, '');
  const [pathPart = '', queryPart = ''] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const first = (segments[0] ?? 'map').toLowerCase() as PageName;
  const page: PageName = VALID_PAGES.has(first) ? first : 'map';
  const param = segments[1] ? decodeURIComponent(segments[1]) : null;
  return {
    page,
    param,
    query: new URLSearchParams(queryPart),
  };
}

export function buildHref(
  page: PageName,
  param?: string | null,
  query?: Record<string, string | null | undefined>
): string {
  const path = param ? `/${page}/${encodeURIComponent(param)}` : `/${page}`;
  const sp = new URLSearchParams();
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v != null && v !== '') sp.set(k, v);
    }
  }
  const qs = sp.toString();
  return `#${path}${qs ? `?${qs}` : ''}`;
}

export function navigate(
  page: PageName,
  param?: string | null,
  query?: Record<string, string | null | undefined>,
  replace = false
): void {
  const target = buildHref(page, param, query);
  if (window.location.hash === target) return;
  if (replace) {
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = target;
  }
}

export function mapHref(regionId: string, sub?: string | null, tab?: 'encounters' | 'trainers' | 'items'): string {
  return buildHref('map', null, { region: regionId, sub: sub ?? undefined, tab: tab ?? undefined });
}

export function pokemonHref(slug: string): string {
  return buildHref('pokemon', slug);
}

export function useRoute(): RouteState {
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return route;
}
