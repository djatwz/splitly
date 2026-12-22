import { useState, type FormEvent } from 'react';
import type { DictKey } from '../lib/i18n';
import { formatMoney, formatPercent, parseAmount, parsePercent, toInputString } from '../lib/money';
import { splitEqual, validateSplit } from '../lib/split';
import { EXPENSE_CATEGORIES, type Category, type Expense, type Group, type SplitMode } from '../lib/types';
import { isoDate, uid } from '../lib/util';
import { useApp } from '../state/app';
import { Dialog } from './Dialog';
import { CategoryIcon, IconAlert, IconTrash } from './Icons';
import { SplitEditor } from './SplitEditor';

interface Props {
  group: Group;
  expense: Expense | null;
  onSave: (e: Expense) => void;
  onDelete: (e: Expense) => void;
  onClose: () => void;
}

const FORM_ID = 'expense-form';

/** Rendered only while open, so state re-initialises for each expense. */
export function ExpenseForm({ group, expense, onSave, onDelete, onClose }: Props) {
  const { t, locale } = useApp();
  const cur = group.currency;
  const allIds = group.members.map((m) => m.id);
  const init = expense?.split;

  const [description, setDescription] = useState(expense?.description ?? '');
  const [amountStr, setAmountStr] = useState(expense ? toInputString(expense.amount, cur) : '');
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? allIds[0] ?? '');
  const [date, setDate] = useState(expense?.date ?? isoDate());
  const [category, setCategory] = useState<Category>(expense?.category ?? 'food');
  const [mode, setMode] = useState<SplitMode>(init?.mode ?? 'equal');
  const [selected, setSelected] = useState<string[]>(init ? allIds.filter((id) => id in init.values) : allIds);
  const [exactStrs, setExactStrs] = useState<Record<string, string>>(() =>
    init?.mode === 'exact'
      ? Object.fromEntries(Object.entries(init.values).map(([k, v]) => [k, toInputString(v, cur)]))
      : {},
  );
  const [pctStrs, setPctStrs] = useState<Record<string, string>>(() =>
    init?.mode === 'percent' ? Object.fromEntries(Object.entries(init.values).map(([k, v]) => [k, formatPercent(v)])) : {},
  );
  const [submitted, setSubmitted] = useState(false);

  const amount = parseAmount(amountStr, cur);
  const parsed: Record<string, number | null> = {};
  for (const id of selected) {
    if (mode === 'equal') parsed[id] = 1;
    else if (mode === 'exact') parsed[id] = (exactStrs[id] ?? '').trim() === '' ? 0 : parseAmount(exactStrs[id] ?? '', cur);
    else parsed[id] = (pctStrs[id] ?? '').trim() === '' ? 0 : parsePercent(pctStrs[id] ?? '');
  }

  const changeMode = (m: SplitMode) => {
    setMode(m);
    if (selected.length === 0) return;
    if (m === 'percent' && selected.every((id) => !pctStrs[id])) {
      const even = splitEqual(10000, selected);
      setPctStrs(Object.fromEntries(selected.map((id) => [id, formatPercent(even[id] ?? 0)])));
    }
    if (m === 'exact' && amount && selected.every((id) => !exactStrs[id])) {
      const even = splitEqual(amount, selected);
      setExactStrs(Object.fromEntries(selected.map((id) => [id, toInputString(even[id] ?? 0, cur)])));
    }
  };

  // Validation (messages shown after the first submit attempt).
  const errors: { field: string; msg: string }[] = [];
  if (!description.trim()) errors.push({ field: 'description', msg: t('errDescription') });
  if (amountStr.trim() === '' || amount === 0) errors.push({ field: 'amount', msg: t('errAmount') });
  else if (amount === null) errors.push({ field: 'amount', msg: t('errAmountFormat') });
  if (!paidBy) errors.push({ field: 'paidBy', msg: t('errPayer') });
  if (!date) errors.push({ field: 'date', msg: t('errDate') });
  const values: Record<string, number> = {};
  if (selected.some((id) => parsed[id] === null)) {
    errors.push({ field: 'split', msg: t('errInvalidValue') });
  } else {
    for (const id of selected) values[id] = parsed[id] ?? 0;
    if (selected.length === 0) errors.push({ field: 'split', msg: t('errNoParticipants') });
    else if (amount) {
      const err = validateSplit(amount, { mode, values });
      if (err?.code === 'exactMismatch') {
        const key: DictKey = err.diff > 0 ? 'errExactUnder' : 'errExactOver';
        const m = (n: number) => formatMoney(n, cur, locale);
        errors.push({ field: 'split', msg: t(key, { sum: m(amount - err.diff), diff: m(Math.abs(err.diff)), total: m(amount) }) });
      } else if (err?.code === 'percentMismatch') {
        const key: DictKey = err.diff > 0 ? 'errPercentUnder' : 'errPercentOver';
        errors.push({ field: 'split', msg: t(key, { sum: formatPercent(10000 - err.diff) }) });
      } else if (err) errors.push({ field: 'split', msg: t('errInvalidValue') });
    }
  }
  const errFor = (f: string) => (submitted ? errors.find((e) => e.field === f)?.msg : undefined);

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setSubmitted(true);
    if (errors.length > 0 || !amount) {
      const first = errors[0]?.field;
      if (first) document.getElementById(`f-${first}`)?.focus();
      return;
    }
    // Drop zero rows for exact/percent so the split only names real participants.
    const clean = mode === 'equal' ? values : Object.fromEntries(Object.entries(values).filter(([, v]) => v > 0));
    onSave({
      id: expense?.id ?? uid(),
      description: description.trim().slice(0, 120),
      amount,
      paidBy,
      date,
      category,
      split: { mode, values: clean },
      createdAt: expense?.createdAt ?? Date.now(),
    });
  };

  const fieldErr = (f: string) => {
    const msg = errFor(f);
    return msg ? (
      <p id={`e-${f}`} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-owes">
        <IconAlert size={16} className="mt-0.5 shrink-0" /> {msg}
      </p>
    ) : null;
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={expense ? t('editExpense') : t('addExpense')}
      footer={
        <>
          {expense && (
            <button type="button" className="btn-danger mr-auto" onClick={() => onDelete(expense)}>
              <IconTrash size={18} /> {t('delete')}
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" form={FORM_ID} className="btn-primary min-w-[110px]">
            {t('save')}
          </button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div>
          <label htmlFor="f-description" className="field-label">{t('description')}</label>
          <input id="f-description" className="input" value={description} maxLength={120} autoComplete="off"
            placeholder={t('descriptionPlaceholder')} onChange={(e) => setDescription(e.target.value)}
            aria-invalid={!!errFor('description')} aria-describedby={errFor('description') ? 'e-description' : undefined} />
          {fieldErr('description')}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="f-amount" className="field-label">{t('amount')} ({cur})</label>
            <input id="f-amount" className="input num font-display text-lg font-bold" inputMode="decimal" autoComplete="off"
              placeholder={cur === 'COP' ? '50000' : '0.00'} value={amountStr} onChange={(e) => setAmountStr(e.target.value)}
              aria-invalid={!!errFor('amount')} aria-describedby={errFor('amount') ? 'e-amount' : undefined} />
            {fieldErr('amount')}
          </div>
          <div>
            <label htmlFor="f-date" className="field-label">{t('date')}</label>
            <input id="f-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)}
              aria-invalid={!!errFor('date')} />
            {fieldErr('date')}
          </div>
        </div>

        <div>
          <label htmlFor="f-paidBy" className="field-label">{t('paidBy')}</label>
          <select id="f-paidBy" className="input" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {group.members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="field-label">{t('category')}</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {EXPENSE_CATEGORIES.map((c) => (
              <label key={c} className="cursor-pointer" title={t(`cat_${c}`)}>
                <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="peer sr-only" />
                <span className="flex flex-col items-center gap-1 rounded-xl border-2 border-transparent bg-sunken px-1 py-2 text-center text-[11px] font-semibold leading-tight text-muted transition peer-checked:border-brand peer-checked:bg-mint-soft peer-checked:text-ink peer-focus-visible:ring-4 peer-focus-visible:ring-mint/60">
                  <span style={{ color: `var(--cat-${c})` }}><CategoryIcon category={c} size={22} /></span>
                  <span className="line-clamp-2">{t(`cat_${c}`)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div id="f-split" tabIndex={-1} className="rounded-xl focus:outline-none">
          <SplitEditor members={group.members} currency={cur} total={amount} mode={mode} onMode={changeMode}
            selected={selected} onSelected={setSelected}
            exactStrs={exactStrs} onExact={(id, v) => setExactStrs((s) => ({ ...s, [id]: v }))}
            pctStrs={pctStrs} onPct={(id, v) => setPctStrs((s) => ({ ...s, [id]: v }))}
            parsed={parsed} showErrors={submitted} />
          {errFor('split') && (
            <p role="alert" className="mt-2 flex items-start gap-2 rounded-xl bg-owes-soft px-3 py-2.5 text-sm font-semibold text-owes">
              <IconAlert size={18} className="mt-px shrink-0" /> {errFor('split')}
            </p>
          )}
        </div>
      </form>
    </Dialog>
  );
}
