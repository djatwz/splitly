import { formatMoney } from '../lib/money';
import { computeBalances } from '../lib/split';
import type { Group } from '../lib/types';
import { useApp } from '../state/app';
import { Avatar } from './Feedback';

export function Balances({ group }: { group: Group }) {
  const { t, locale } = useApp();
  const balances = computeBalances(group);
  const max = Math.max(1, ...Object.values(balances).map(Math.abs));
  const rows = [...group.members].sort((a, b) => (balances[b.id] ?? 0) - (balances[a.id] ?? 0));

  return (
    <section className="card p-5" aria-labelledby="bal-title">
      <h2 id="bal-title" className="text-xl font-bold">{t('balancesTitle')}</h2>
      <p className="mt-1 text-sm text-muted">{t('balancesHint')}</p>
      <ul className="mt-5 flex flex-col gap-4">
        {rows.map((m, i) => {
          const b = balances[m.id] ?? 0;
          const pct = (Math.abs(b) / max) * 50;
          const money = formatMoney(Math.abs(b), group.currency, locale);
          const label = b > 0 ? t('isOwed', { amount: money }) : b < 0 ? t('owes', { amount: money }) : t('settled');
          return (
            <li key={m.id} className="animate-rise-in" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="flex items-center gap-2.5">
                <Avatar name={m.name} size={30} />
                <span className="min-w-0 flex-1 truncate font-semibold">{m.name}</span>
                <span className={`num text-sm font-bold ${b > 0 ? 'text-owed' : b < 0 ? 'text-owes' : 'text-muted'}`}>
                  {label}
                </span>
              </div>
              {/* Diverging bar: left of centre = owes, right = is owed */}
              <div className="relative mt-2 h-2.5 rounded-full bg-sunken" aria-hidden="true">
                <span className="absolute left-1/2 top-[-3px] h-[16px] w-px bg-line" />
                {b !== 0 && (
                  <span
                    className={`absolute top-0 h-full animate-grow-x ${b > 0 ? 'rounded-r-full bg-owed' : 'rounded-l-full bg-owes'}`}
                    style={{
                      width: `${pct}%`,
                      left: b > 0 ? '50%' : `${50 - pct}%`,
                      transformOrigin: b > 0 ? 'left' : 'right',
                      animationDelay: `${120 + i * 50}ms`,
                    }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
