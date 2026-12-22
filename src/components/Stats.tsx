import { formatMoney } from '../lib/money';
import { computeStats } from '../lib/split';
import { EXPENSE_CATEGORIES, type Group } from '../lib/types';
import { useApp } from '../state/app';
import { Donut } from './Donut';
import { Avatar } from './Feedback';

export function Stats({ group }: { group: Group }) {
  const { t, locale } = useApp();
  const stats = computeStats(group);
  const money = (n: number) => formatMoney(n, group.currency, locale);

  if (stats.count === 0) {
    return <div className="card px-6 py-12 text-center text-muted animate-rise-in">{t('noStats')}</div>;
  }

  const slices = EXPENSE_CATEGORIES.filter((c) => (stats.byCategory[c] ?? 0) > 0).map((c) => ({
    key: c,
    label: t(`cat_${c}`),
    value: stats.byCategory[c] ?? 0,
    color: `var(--cat-${c})`,
    display: money(stats.byCategory[c] ?? 0),
  }));
  const maxShare = Math.max(1, ...Object.values(stats.shareByMember));
  const avg = Math.round(stats.total / Math.max(1, group.members.length));

  const tiles = [
    { label: t('totalSpent'), value: money(stats.total) },
    { label: t('expensesLabel'), value: String(stats.count) },
    { label: t('averagePerPerson'), value: money(avg) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <h2 className="sr-only">{t('statsTitle')}</h2>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {tiles.map((x, i) => (
          <div key={x.label} className="card p-3 animate-rise-in sm:p-4" style={{ animationDelay: `${i * 50}ms` }}>
            <p className="text-xs font-semibold text-muted">{x.label}</p>
            <p className="num mt-1 break-words font-display text-base font-extrabold sm:text-2xl">{x.value}</p>
          </div>
        ))}
      </div>

      <section className="card p-5" aria-labelledby="cat-title">
        <h3 id="cat-title" className="mb-4 text-lg font-bold">{t('byCategory')}</h3>
        <Donut slices={slices} centerLabel={t('totalSpent')} centerValue={money(stats.total)} />
      </section>

      <section className="card p-5" aria-labelledby="pp-title">
        <h3 id="pp-title" className="text-lg font-bold">{t('perPersonTitle')}</h3>
        <p className="mt-1 text-sm text-muted">{t('perPersonHint')}</p>
        <ul className="mt-4 flex flex-col gap-4">
          {group.members.map((m, i) => {
            const share = stats.shareByMember[m.id] ?? 0;
            return (
              <li key={m.id}>
                <div className="flex items-center gap-2.5">
                  <Avatar name={m.name} size={28} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{m.name}</span>
                  <span className="num text-right">
                    <span className="block font-bold">{money(share)}</span>
                    <span className="block text-xs text-muted">
                      {t('paidAmount', { amount: money(stats.paidByMember[m.id] ?? 0) })}
                    </span>
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 rounded-full bg-sunken" aria-hidden="true">
                  <div
                    className="h-full origin-left animate-grow-x rounded-full bg-brand"
                    style={{ width: `${(share / maxShare) * 100}%`, animationDelay: `${i * 60}ms` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
