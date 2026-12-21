import { useRef, type KeyboardEvent } from 'react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

interface TabsProps<T extends string> {
  label: string;
  items: Array<TabItem<T>>;
  value: T;
  onChange: (next: T) => void;
}

/**
 * Accessible single-row underline tablist following Modern Web Guidance:
 * - Styled strictly from aria-selected="true" with a ::after border-block-end underline.
 * - Arrow-key roving focus where selection follows focus.
 */
export function Tabs<T extends string>({ label, items, value, onChange }: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }
    e.preventDefault();
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = items.length - 1;

    const target = items[nextIdx];
    onChange(target.id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[nextIdx]?.focus();
    buttons?.[nextIdx]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className="-mb-px flex gap-5 overflow-x-auto"
    >
      {items.map((item, idx) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            tabIndex={selected ? 0 : -1}
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className="studio-tab inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="tabular-nums rounded-full bg-[var(--bg-rail)] px-1.5 py-0.2 text-[10px] text-[var(--ink-secondary)]">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
