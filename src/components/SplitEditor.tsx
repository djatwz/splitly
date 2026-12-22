import { formatMoney, formatPercent } from '../lib/money';
import { splitEqual } from '../lib/split';
import type { Currency, Member, SplitMode } from '../lib/types';
import { useApp } from '../state/app';
import { Avatar } from './Feedback';
import { IconCheck } from './Icons';

interface Props {
  members: Member[];
  currency: Currency;
  total: number | null;
  mode: SplitMode;
  onMode: (m: SplitMode) => void;
  selected: string[];
  onSelected: (ids: string[]) => void;
  exactStrs: Record<string, string>;
  onExact: (id: string, v: string) => void;
  pctStrs: Record<string, string>;
  onPct: (id: string, v: string) => void;
  /** Parsed values (minor units or basis points); null = unparseable input. */
  parsed: Record<string, number | null>;
  showErrors: boolean;
}

export function SplitEditor(p: Props) {
  const { t, locale } = useApp();
  const money = (n: number) => formatMoney(n, p.currency, locale);
  const modes: [SplitMode, string][] = [
    ['equal', t('splitEqual')],
    ['exact', t('splitExact')],
    ['percent', t('splitPercent')],
  ];
  const isSel = (id: string) => p.selected.includes(id);
  const toggle = (id: string) =>
    p.onSelected(isSel(id) ? p.selected.filter((x) => x !== id) : p.members.map((m) => m.id).filter((x) => x === id || isSel(x)));

  const equalShares = p.total && p.mode === 'equal' ? splitEqual(p.total, p.selected) : {};
  const sum = p.selected.reduce((s, id) => s + (p.parsed[id] ?? 0), 0);

  let status: { text: string; ok: boolean } | null = null;
  if (p.mode === 'exact' && p.total) {
    const diff = p.total - sum;
    status =
      diff === 0
        ? { text: t('allAssigned'), ok: true }
        : diff > 0
          ? { text: t('remaining', { amount: money(diff) }), ok: false }
          : { text: t('overBy', { amount: money(-diff) }), ok: false };
  }
  if (p.mode === 'percent') {
    const diff = 10000 - sum;
    status =
      diff === 0
        ? { text: t('allAssigned'), ok: true }
        : diff > 0
          ? { text: t('remaining', { amount: `${formatPercent(diff)}%` }), ok: false }
          : { text: t('overBy', { amount: `${formatPercent(-diff)}%` }), ok: false };
  }

  return (
    <fieldset>
      <legend className="field-label">{t('splitHow')}</legend>
      <div role="radiogroup" aria-label={t('splitHow')} className="grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1">
        {modes.map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={p.mode === m}
            onClick={() => p.onMode(m)}
            className={`min-h-[40px] rounded-lg px-2 text-sm font-semibold transition ${
              p.mode === m ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-1 mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold">{t('splitBetween')}</span>
        <span className="flex gap-1 text-sm">
          <button type="button" className="rounded-md px-2 py-1 font-semibold text-brand hover:bg-sunken" onClick={() => p.onSelected(p.members.map((m) => m.id))}>
            {t('selectAll')}
          </button>
          <button type="button" className="rounded-md px-2 py-1 font-semibold text-muted hover:bg-sunken" onClick={() => p.onSelected([])}>
            {t('selectNone')}
          </button>
        </span>
      </div>

      <ul className="divide-y divide-line/70 rounded-xl border border-line">
        {p.members.map((m) => {
          const sel = isSel(m.id);
          const invalid = p.showErrors && sel && p.mode !== 'equal' && p.parsed[m.id] === null;
          const inputId = `split-${m.id}`;
          return (
            <li key={m.id} className="flex min-h-[56px] items-center gap-3 px-3 py-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input type="checkbox" className="peer sr-only" checked={sel} onChange={() => toggle(m.id)} />
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-mint/60 ${
                    sel ? 'border-brand bg-brand text-brand-ink' : 'border-line'
                  }`}
                >
                  {sel && <IconCheck size={14} strokeWidth={3} />}
                </span>
                <Avatar name={m.name} size={28} />
                <span className={`truncate font-medium ${sel ? '' : 'text-muted'}`}>{m.name}</span>
              </label>
              {p.mode === 'equal' && sel && p.total ? (
                <span className="num text-sm text-muted">{money(equalShares[m.id] ?? 0)}</span>
              ) : null}
              {p.mode !== 'equal' && sel && (
                <div className="relative w-32 shrink-0">
                  <label htmlFor={inputId} className="sr-only">
                    {m.name} — {p.mode === 'exact' ? t('amount') : '%'}
                  </label>
                  <input
                    id={inputId}
                    inputMode="decimal"
                    autoComplete="off"
                    className="input num min-h-[40px] py-1.5 pr-8 text-right"
                    placeholder="0"
                    aria-invalid={invalid}
                    value={p.mode === 'exact' ? (p.exactStrs[m.id] ?? '') : (p.pctStrs[m.id] ?? '')}
                    onChange={(e) => (p.mode === 'exact' ? p.onExact : p.onPct)(m.id, e.target.value)}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">
                    {p.mode === 'exact' ? '' : '%'}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {status && p.selected.length > 0 && (
        <p
          className={`mt-2 flex items-center gap-1.5 text-sm font-semibold ${status.ok ? 'text-owed' : 'text-muted'}`}
          aria-live="polite"
        >
          {status.ok && <IconCheck size={16} />}
          {status.text}
        </p>
      )}
    </fieldset>
  );
}
