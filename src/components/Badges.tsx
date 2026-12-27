import React from 'react';
import { spriteUrl } from '../lib/assets';
import {
  TYPE_COLORS,
  categorySpritePath,
  formatCategoryLabel,
  formatTypeLabel,
  normalizeTypeKey,
} from '../lib/format';
import { type EncounterStatus } from '../lib/nuzlocke';

export function TypeBadge({ type, compact = false }: { type: string; compact?: boolean }) {
  const key = normalizeTypeKey(type);
  const colors = TYPE_COLORS[key] ?? TYPE_COLORS.none!;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[3px] border font-semibold uppercase tracking-wide leading-none whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'
      }`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        borderColor: colors.border,
        textShadow: colors.text === '#fffdf7' ? '0 1px 0 rgba(0,0,0,0.3)' : undefined,
      }}
    >
      {formatTypeLabel(type)}
    </span>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  const path = categorySpritePath(category);
  const src = spriteUrl(path);
  const label = formatCategoryLabel(category);
  if (!src) {
    return <span className="text-[11px] text-[var(--sg-muted)]">—</span>;
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-[3px] border border-[var(--sg-border)] bg-[var(--sg-surface-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--sg-text-secondary)]"
      title={label}
    >
      <img src={src} alt={label} className="pixelated h-3.5 w-auto object-contain" />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

export function PokemonSprite({
  src,
  alt,
  size = 40,
  className = '',
}: {
  src: string | null | undefined;
  alt: string;
  size?: number;
  className?: string;
}) {
  const resolved = spriteUrl(src);
  if (!resolved) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded bg-[var(--sg-bg-subtle)] text-[10px] font-pixel text-[var(--sg-muted)] ${className}`}
        style={{ width: size, height: size }}
        aria-label={alt}
      >
        ?
      </span>
    );
  }
  return (
    <img
      src={resolved}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={`pixelated object-contain select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function ItemIcon({
  src,
  alt,
  size = 22,
  className = '',
}: {
  src: string | null | undefined;
  alt: string;
  size?: number;
  className?: string;
}) {
  const resolved = spriteUrl(src);
  if (!resolved) return null;
  return (
    <img
      src={resolved}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={`pixelated object-contain select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function StatusDot({
  status,
  size = 'sm',
  title,
}: {
  status: EncounterStatus | 'mixed' | 'empty';
  size?: 'xs' | 'sm';
  title?: string;
}) {
  if (status === 'empty' || status === 'pending') return null;
  const color =
    status === 'caught'
      ? '#58c28d'
      : status === 'missed'
        ? '#e4746b'
        : status === 'skipped'
          ? '#84a7af'
          : '#e7b14a';
  const dim = size === 'xs' ? 'h-2 w-2' : 'h-2.5 w-2.5';
  return (
    <span
      className={`inline-block rounded-full border border-black/50 ${dim}`}
      style={{ backgroundColor: color }}
      title={title ?? `Nuzlocke: ${status}`}
    />
  );
}

export function DupesBadge() {
  return (
    <span
      className="inline-flex items-center rounded-[3px] border border-[var(--sg-amber)]/60 bg-[var(--sg-amber-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--sg-amber-bright)]"
      title="Already caught in this evolution line (Dupes Clause)"
    >
      Dupe
    </span>
  );
}

export function PanelEmpty({
  icon,
  title,
  description,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded border border-dashed border-[var(--sg-border)] bg-[var(--sg-bg-subtle)]/60 px-6 py-10 text-center">
      {icon && <div className="mb-2 text-[var(--sg-muted)]">{icon}</div>}
      <p className="text-sm font-medium text-[var(--sg-text)]">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-[var(--sg-muted)]">{description}</p>}
    </div>
  );
}
