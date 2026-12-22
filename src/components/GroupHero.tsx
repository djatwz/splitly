import { formatMoney } from '../lib/money';
import { computeStats } from '../lib/split';
import type { Group } from '../lib/types';
import { useApp } from '../state/app';
import { Avatar } from './Feedback';
import { IconChevronDown, IconDots, IconPlus, IconShare, IconSparkle } from './Icons';

interface Props {
  group: Group;
  groupCount: number;
  onSwitch: () => void;
  onOptions: () => void;
  onShare: () => void;
  onAddExpense: () => void;
  onClearExample: () => void;
}

export function GroupHero({ group, groupCount, onSwitch, onOptions, onShare, onAddExpense, onClearExample }: Props) {
  const { t, locale } = useApp();
  const stats = computeStats(group);

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] bg-brand p-5 text-brand-ink shadow-pop sm:p-7">
      {/* Decorative split-circle motif */}
      <svg className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 opacity-25 sm:h-60 sm:w-60" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 5a45 45 0 1 0 0 90z" fill="rgb(var(--mint))" className="dark:fill-[rgb(var(--brand-ink))]" />
        <path d="M55 5.3a45 45 0 0 1 0 89.4z" fill="rgb(var(--sun))" />
      </svg>

      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <h1 className="min-w-0 text-2xl font-extrabold sm:text-3xl">
            <button
              type="button"
              onClick={onSwitch}
              className="-ml-2 flex max-w-full items-center gap-1 rounded-xl px-2 py-1 text-left transition hover:bg-white/10 focus-visible:outline-brand-ink"
              aria-haspopup="dialog"
              title={t('switchGroup')}
            >
              <span className="truncate">{group.name}</span>
              <IconChevronDown className="shrink-0 opacity-80" />
              <span className="sr-only">({t('switchGroup')})</span>
              {groupCount > 1 && (
                <span className="ml-1 rounded-full bg-white/15 px-2 font-sans text-xs font-bold">{groupCount}</span>
              )}
            </button>
          </h1>
          <button
            type="button"
            className="icon-btn -mr-2 text-brand-ink hover:bg-white/10"
            onClick={onOptions}
            aria-label={t('groupMenu')}
            aria-haspopup="dialog"
          >
            <IconDots />
          </button>
        </div>

        {group.isExample && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-sun/95 px-3.5 py-2.5 text-sm text-[#2a1d04]">
            <span className="flex items-center gap-1.5 font-bold">
              <IconSparkle size={16} /> {t('example')}
            </span>
            <span className="flex-1 basis-48">{t('exampleNote')}</span>
            <button
              type="button"
              onClick={onClearExample}
              className="rounded-lg bg-[#2a1d04] px-3 py-1.5 text-xs font-bold text-sun transition hover:brightness-125"
            >
              {t('clearExample')}
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium opacity-80">{t('totalSpent')}</p>
            <p className="num font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              {formatMoney(stats.total, group.currency, locale)}
            </p>
            <p className="mt-1 text-sm opacity-80">
              {t('expenseCount', { count: stats.count })} · {group.currency}
            </p>
          </div>
          <ul className="flex -space-x-2" aria-label={t('members')}>
            {group.members.slice(0, 6).map((m) => (
              <li key={m.id} title={m.name}>
                <Avatar name={m.name} size={36} />
                <span className="sr-only">{m.name}</span>
              </li>
            ))}
            {group.members.length > 6 && (
              <li className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-xs font-bold ring-2 ring-brand">
                +{group.members.length - 6}
              </li>
            )}
          </ul>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={onAddExpense}
            className="btn bg-mint text-[#0b2a1d] hover:brightness-105 dark:bg-brand-ink dark:text-mint"
          >
            <IconPlus size={18} /> {t('addExpense')}
          </button>
          <button type="button" onClick={onShare} className="btn bg-white/10 text-brand-ink ring-1 ring-inset ring-white/25 hover:bg-white/20 dark:bg-black/5 dark:ring-black/20 dark:hover:bg-black/10">
            <IconShare size={18} /> {t('shareSummary')}
          </button>
        </div>
      </div>
    </section>
  );
}
