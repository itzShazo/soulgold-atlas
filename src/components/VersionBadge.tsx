import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { checkUpstreamVersion } from '../lib/data';

export function VersionBadge({ localVersion }: { localVersion: string }) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'current' | 'update' | 'offline'>('idle');
  const [upstream, setUpstream] = useState<string | null>(null);

  const handleCheck = async () => {
    setStatus('checking');
    try {
      const latest = await checkUpstreamVersion();
      setUpstream(latest);
      setStatus(latest === localVersion ? 'current' : 'update');
    } catch {
      setStatus('offline');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCheck}
      title={
        status === 'update'
          ? `Upstream ${upstream} available (bundled ${localVersion}). Run npm run sync-data to update.`
          : status === 'current'
            ? `Up to date with upstream (${localVersion})`
            : status === 'offline'
              ? 'Could not reach upstream version.json (offline or blocked)'
              : 'Click to check upstream Soul Gold version'
      }
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono-data text-[10px] font-semibold transition-colors ${
        status === 'update'
          ? 'border-[var(--sg-amber)] bg-[var(--sg-amber-soft)] text-[var(--sg-amber-bright)]'
          : status === 'current'
            ? 'border-[var(--sg-success)]/60 bg-[var(--sg-success-soft)] text-[var(--sg-success)]'
            : 'border-[var(--sg-border)] bg-[var(--sg-bg-subtle)] text-[var(--sg-muted)] hover:text-[var(--sg-text)]'
      }`}
    >
      <span>{localVersion}</span>
      {status === 'update' && upstream && <span>→ {upstream}</span>}
      {status === 'checking' && <RefreshCw className="h-2.5 w-2.5 animate-spin" />}
    </button>
  );
}
