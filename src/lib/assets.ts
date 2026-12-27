/**
 * Asset URL helpers anchored to Vite's `import.meta.env.BASE_URL` so every
 * request resolves safely on GitHub Pages subpaths (e.g. `/soulgold-atlas/`).
 */

export function baseUrl(): string {
  const raw = import.meta.env.BASE_URL ?? '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function stripQuery(assetPath: string): string {
  return assetPath.trim().split('?')[0]?.replace(/^\/+/, '').trim() ?? '';
}

export function dataUrl(relativePath: string): string {
  const clean = stripQuery(relativePath).replace(/^data\//, '');
  return `${baseUrl()}data/${clean}`;
}

export function spriteUrl(spritePath: string | null | undefined): string | null {
  if (!spritePath || !spritePath.trim()) return null;
  const clean = stripQuery(spritePath);
  if (!clean) return null;
  const normalized = clean.startsWith('sprites/') ? clean : `sprites/${clean}`;
  return `${baseUrl()}${normalized}`;
}

export function mapUrl(filename: string): string {
  const clean = stripQuery(filename).replace(/^maps\//, '');
  return `${baseUrl()}maps/${clean}`;
}
