import { CheckCircle2, Database, Loader2 } from 'lucide-react';

interface SaveStatusPillProps {
  saving: boolean;
  lastSavedAt: string | null;
  itemCount: number;
  onClick: () => void;
}

export function SaveStatusPill({
  saving,
  lastSavedAt,
  itemCount,
  onClick,
}: SaveStatusPillProps) {
  const timeStr = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <button
      type="button"
      onClick={onClick}
      title="Open Offline Vault & Backup"
      className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-left text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
    >
      <span className="inline-flex items-center gap-1.5">
        {saving ? (
          <Loader2 className="h-3 w-3 animate-spin text-[var(--accent)]" />
        ) : (
          <CheckCircle2 className="h-3 w-3 text-[var(--status-ok)]" />
        )}
        <span>{saving ? 'Saving offline...' : timeStr ? `Saved offline ${timeStr}` : 'Saved offline'}</span>
      </span>
      <span className="tabular-nums inline-flex items-center gap-1 text-[10px] text-[var(--ink-tertiary)]">
        <Database className="h-3 w-3" />
        {itemCount}
      </span>
    </button>
  );
}
