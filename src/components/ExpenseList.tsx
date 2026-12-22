import { formatMoney } from '../lib/money';
import { isSettlement } from '../lib/split';
import type { Expense, Group } from '../lib/types';
import { daysAgo } from '../lib/util';
import { useApp } from '../state/app';
import { CategoryBadge, IconPlus } from './Icons';

interface Props {
  group: Group;
  onEdit: (e: Expense) => void;
  onAdd: () => void;
}

export function ExpenseList({ group, onEdit, onAdd }: Props) {
  const { t, locale } = useApp();
  const name = (id: string) => group.members.find((m) => m.id === id)?.name ?? '?';

  if (group.expenses.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center animate-rise-in">
        <CategoryBadge category="food" size={56} />
        <h2 className="mt-4 text-xl font-bold">{t('noExpensesTitle')}</h2>
        <p className="mt-1 max-w-xs text-muted">{t('noExpensesBody')}</p>
        <button type="button" className="btn-primary mt-5" onClick={onAdd}>
          <IconPlus size={18} /> {t('addExpense')}
        </button>
      </div>
    );
  }

  const sorted = [...group.expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const byDate = new Map<string, Expense[]>();
  for (const e of sorted) byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]);

  const today = daysAgo(0);
  const yesterday = daysAgo(1);
  const dateLabel = (iso: string) => {
    if (iso === today) return t('today');
    if (iso === yesterday) return t('yesterday');
    const [y, m, d] = iso.split('-').map(Number);
    return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(
      new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1),
    );
  };

  let index = 0;
  return (
    <div className="flex flex-col gap-5">
      {[...byDate.entries()].map(([date, items]) => (
        <section key={date} aria-label={dateLabel(date)}>
          <h3 className="mb-2 px-1 font-sans text-xs font-bold uppercase tracking-[0.12em] text-muted">
            {dateLabel(date)}
          </h3>
          <ul className="card divide-y divide-line/70 overflow-hidden">
            {items.map((e) => {
              const settlement = isSettlement(e);
              const to = Object.keys(e.split.values)[0] ?? '';
              const delay = Math.min(index++, 10) * 35;
              return (
                <li key={e.id} className="animate-rise-in" style={{ animationDelay: `${delay}ms` }}>
                  <button
                    type="button"
                    onClick={() => onEdit(e)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-sunken/60 focus-visible:-outline-offset-2"
                  >
                    <CategoryBadge category={e.category} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {settlement ? t('settlementLine', { from: name(e.paidBy), to: name(to) }) : e.description}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {settlement ? t('cat_settlement') : t('paidByLine', { name: name(e.paidBy) })}
                      </span>
                    </span>
                    <span
                      className={`num shrink-0 font-display text-base font-bold ${settlement ? 'text-muted' : ''}`}
                    >
                      {formatMoney(e.amount, group.currency, locale)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
