import { formatMoney } from '../lib/money';
import { settleUp } from '../lib/settle';
import { computeBalances } from '../lib/split';
import type { Group, Transfer } from '../lib/types';
import { useApp } from '../state/app';
import { Avatar } from './Feedback';
import { IconArrowRight, IconCheck } from './Icons';

interface Props {
  group: Group;
  onMarkPaid: (tr: Transfer) => void;
}

export function SettleUp({ group, onMarkPaid }: Props) {
  const { t, locale } = useApp();
  const transfers = settleUp(computeBalances(group), group.members.map((m) => m.id));
  const name = (id: string) => group.members.find((m) => m.id === id)?.name ?? '?';

  if (transfers.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center animate-rise-in">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-soft text-owed">
          <IconCheck size={28} />
        </span>
        <h2 className="mt-4 text-xl font-bold">{t('allSettledTitle')}</h2>
        <p className="mt-1 text-muted">{t('allSettledBody')}</p>
      </div>
    );
  }

  return (
    <section aria-labelledby="settle-title">
      <div className="mb-3 px-1">
        <h2 id="settle-title" className="text-xl font-bold">{t('settleTitle')}</h2>
        <p className="text-sm text-muted">
          {transfers.length === 1 ? t('settleHintOne') : t('settleHint', { count: transfers.length })}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {transfers.map((tr, i) => (
          <li
            key={`${tr.from}-${tr.to}`}
            className="card flex flex-col gap-3 p-4 animate-rise-in sm:flex-row sm:items-center"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Avatar name={name(tr.from)} size={36} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{name(tr.from)}</span>
                <span className="block text-xs text-muted">{t('pays')}</span>
              </span>
              <IconArrowRight className="mx-1 shrink-0 text-muted" />
              <Avatar name={name(tr.to)} size={36} />
              <span className="min-w-0 truncate font-semibold">{name(tr.to)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="num font-display text-xl font-extrabold">
                {formatMoney(tr.amount, group.currency, locale)}
              </span>
              <button
                type="button"
                className="btn-soft"
                onClick={() => onMarkPaid(tr)}
                aria-label={`${t('markPaid')}: ${name(tr.from)} → ${name(tr.to)}`}
              >
                <IconCheck size={18} /> {t('markPaid')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
