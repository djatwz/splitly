import { useState, type FormEvent } from 'react';
import { membersInUse } from '../lib/split';
import { CURRENCIES, type Currency, type Group, type Member } from '../lib/types';
import { uid } from '../lib/util';
import { useApp } from '../state/app';
import { Dialog } from './Dialog';
import { Avatar } from './Feedback';
import { IconAlert, IconPlus, IconX } from './Icons';

interface Props {
  group: Group | null;
  onSave: (data: { name: string; currency: Currency; members: Member[] }) => void;
  onClose: () => void;
}

const FORM_ID = 'group-form';

export function GroupForm({ group, onSave, onClose }: Props) {
  const { t, lang } = useApp();
  const [name, setName] = useState(group?.name ?? '');
  const [currency, setCurrency] = useState<Currency>(group?.currency ?? (lang === 'es' ? 'COP' : 'USD'));
  const [members, setMembers] = useState<Member[]>(group?.members ?? []);
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const inUse = membersInUse(group?.expenses ?? []);
  const locked = (group?.expenses.length ?? 0) > 0;

  const addDraft = (): Member[] => {
    const n = draft.trim().slice(0, 40);
    if (!n) return members;
    if (members.some((m) => m.name.toLowerCase() === n.toLowerCase())) {
      setNote(t('memberDuplicate'));
      return members;
    }
    const next = [...members, { id: uid(), name: n }];
    setMembers(next);
    setDraft('');
    setNote(null);
    return next;
  };

  const remove = (m: Member) => {
    if (inUse.has(m.id)) {
      setNote(t('memberInUse', { name: m.name }));
      return;
    }
    setMembers((ms) => ms.filter((x) => x.id !== m.id));
    setNote(null);
  };

  const nameErr = submitted && !name.trim() ? t('needName') : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const finalMembers = addDraft();
    if (!name.trim()) {
      document.getElementById('g-name')?.focus();
      return;
    }
    if (finalMembers.length < 2) {
      document.getElementById('g-member')?.focus();
      return;
    }
    onSave({ name: name.trim().slice(0, 60), currency, members: finalMembers });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={group ? t('editGroup') : t('newGroup')}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button type="submit" form={FORM_ID} className="btn-primary">
            {group ? t('saveGroup') : t('createGroup')}
          </button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div>
          <label htmlFor="g-name" className="field-label">{t('groupName')}</label>
          <input id="g-name" className="input" value={name} maxLength={60} placeholder={t('groupNamePlaceholder')}
            onChange={(e) => setName(e.target.value)} aria-invalid={!!nameErr} aria-describedby={nameErr ? 'g-name-err' : undefined} />
          {nameErr && (
            <p id="g-name-err" className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-owes">
              <IconAlert size={16} /> {nameErr}
            </p>
          )}
        </div>

        <fieldset>
          <legend className="field-label">{t('currency')}</legend>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-sunken p-1">
            {CURRENCIES.map((c) => (
              <label key={c} className={locked ? 'cursor-not-allowed' : 'cursor-pointer'}>
                <input type="radio" name="currency" value={c} checked={currency === c} disabled={locked && currency !== c}
                  onChange={() => setCurrency(c)} className="peer sr-only" />
                <span className="flex min-h-[40px] items-center justify-center rounded-lg text-sm font-bold text-muted transition peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-card peer-disabled:opacity-40 peer-focus-visible:ring-4 peer-focus-visible:ring-mint/60">
                  {c}
                </span>
              </label>
            ))}
          </div>
          {locked && <p className="mt-1.5 text-sm text-muted">{t('currencyLocked')}</p>}
        </fieldset>

        <div>
          <label htmlFor="g-member" className="field-label">{t('members')}</label>
          {members.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-2">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-1.5 rounded-full bg-sunken py-1 pl-1 pr-1 text-sm font-semibold animate-rise-in">
                  <Avatar name={m.name} size={26} />
                  <span className="max-w-[10rem] truncate">{m.name}</span>
                  <button type="button" onClick={() => remove(m)} aria-label={t('removeMember', { name: m.name })}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:bg-line hover:text-ink">
                    <IconX size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input id="g-member" className="input" value={draft} maxLength={40} placeholder={t('addMemberPlaceholder')} autoComplete="off"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDraft();
                }
              }}
              aria-invalid={submitted && members.length < 2}
              aria-describedby="g-member-hint" />
            <button type="button" className="btn-soft shrink-0" onClick={addDraft}>
              <IconPlus size={18} /> {t('addMember')}
            </button>
          </div>
          <p id="g-member-hint" className={`mt-1.5 text-sm ${(submitted && members.length < 2) || note ? 'font-medium text-owes' : 'text-muted'}`} aria-live="polite">
            {note ?? (members.length < 2 ? t('needMembers') : t('memberCount', { count: members.length }))}
          </p>
        </div>
      </form>
    </Dialog>
  );
}
