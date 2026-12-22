import type { KeyboardEvent } from 'react';

export type TabKey = 'expenses' | 'balances' | 'settle' | 'stats';

interface Props {
  tabs: { key: TabKey; label: string }[];
  active: TabKey;
  onChange: (k: TabKey) => void;
}

/** WAI-ARIA tabs with arrow-key navigation. */
export function Tabs({ tabs, active, onChange }: Props) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.key === active);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = tabs.length - 1;
    const tab = tabs[next];
    if (tab) {
      e.preventDefault();
      onChange(tab.key);
      document.getElementById(`tab-${tab.key}`)?.focus();
    }
  };
  return (
    <div
      role="tablist"
      onKeyDown={onKey}
      className="sticky top-16 z-20 -mx-4 grid grid-cols-4 gap-1 border-b border-line/60 bg-bg/90 px-4 py-2 backdrop-blur-md"
    >
      {tabs.map((t) => {
        const sel = t.key === active;
        return (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            role="tab"
            type="button"
            aria-selected={sel}
            aria-controls={`panel-${t.key}`}
            tabIndex={sel ? 0 : -1}
            onClick={() => onChange(t.key)}
            className={`min-h-[42px] truncate rounded-xl px-1 text-sm font-semibold transition ${
              sel ? 'bg-ink text-bg' : 'text-muted hover:bg-sunken hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
