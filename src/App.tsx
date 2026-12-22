import { useRef, useState, type ChangeEvent } from 'react';
import { Balances } from './components/Balances';
import { ExpenseForm } from './components/ExpenseForm';
import { ExpenseList } from './components/ExpenseList';
import { ConfirmHost, Toasts } from './components/Feedback';
import { GroupForm } from './components/GroupForm';
import { GroupHero } from './components/GroupHero';
import { CopyFallback, GroupOptions } from './components/GroupOptions';
import { GroupSwitcher } from './components/GroupSwitcher';
import { Header, Logo } from './components/Header';
import { IconPlus, IconUpload } from './components/Icons';
import { SettleUp } from './components/SettleUp';
import { Stats } from './components/Stats';
import { Tabs, type TabKey } from './components/Tabs';
import { copyText, downloadFile, readFileText } from './lib/browser';
import { parseGroupJson, serializeGroup } from './lib/groupIO';
import { formatMoney } from './lib/money';
import { isSettlement } from './lib/split';
import { buildSummary } from './lib/summary';
import type { Expense, Transfer } from './lib/types';
import { isoDate, slugify, uid } from './lib/util';
import { useApp } from './state/app';
import { useStore } from './state/store';

type ExpenseEditor = { expense: Expense | null } | null;

export default function App() {
  const { t, lang, locale, toast, confirm } = useApp();
  const { state, dispatch, activeGroup: group, saveFailed } = useStore(lang);
  const [tab, setTab] = useState<TabKey>('expenses');
  const [editor, setEditor] = useState<ExpenseEditor>(null);
  const [groupForm, setGroupForm] = useState<'new' | 'edit' | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const name = (id: string) => group?.members.find((m) => m.id === id)?.name ?? '?';

  const share = async () => {
    if (!group) return;
    const text = buildSummary(group, t, locale);
    if (await copyText(text)) toast(t('copied'));
    else setCopyFallback(text);
  };

  const exportGroup = () => {
    if (!group) return;
    downloadFile(`splitly-${slugify(group.name)}-${isoDate()}.json`, serializeGroup(group));
    toast(t('exported'));
  };

  const onImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const g = parseGroupJson(await readFileText(file));
      if (!g) throw new Error('invalid');
      dispatch({ type: 'importGroup', group: g });
      setTab('expenses');
      toast(t('imported', { name: g.name }));
    } catch {
      toast(t('importFailed'), 'error');
    }
  };

  const deleteGroup = async () => {
    if (!group) return;
    const ok = await confirm({ title: t('deleteGroup'), body: t('deleteGroupConfirm', { name: group.name }), confirmLabel: t('delete'), danger: true });
    if (ok) dispatch({ type: 'deleteGroup', id: group.id });
  };

  const deleteExpense = async (e: Expense) => {
    if (!group) return;
    const ok = await confirm({ title: t('deleteExpenseConfirm'), body: e.description, confirmLabel: t('delete'), danger: true });
    if (ok) {
      dispatch({ type: 'deleteExpense', groupId: group.id, expenseId: e.id });
      setEditor(null);
    }
  };

  const markPaid = async (tr: Transfer) => {
    if (!group) return;
    const amount = formatMoney(tr.amount, group.currency, locale);
    const ok = await confirm({ title: t('markPaid'), body: t('markPaidConfirm', { from: name(tr.from), to: name(tr.to), amount }), confirmLabel: t('markPaid') });
    if (!ok) return;
    dispatch({
      type: 'upsertExpense',
      groupId: group.id,
      expense: { id: uid(), description: t('settlementDescription'), amount: tr.amount, paidBy: tr.from, date: isoDate(), category: 'settlement', split: { mode: 'exact', values: { [tr.to]: tr.amount } }, createdAt: Date.now() },
    });
    toast(t('markedPaid'));
  };

  const openExpense = (e: Expense) => (isSettlement(e) ? void deleteExpense(e) : setEditor({ expense: e }));

  const tabs = [
    { key: 'expenses' as const, label: t('tabExpenses') },
    { key: 'balances' as const, label: t('tabBalances') },
    { key: 'settle' as const, label: t('tabSettle') },
    { key: 'stats' as const, label: t('tabStats') },
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {t('skipToContent')}
      </a>
      <Header />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 sm:pb-12">
        {saveFailed && (
          <p role="alert" className="mb-4 rounded-xl bg-owes-soft px-4 py-3 text-sm font-semibold text-owes">{t('saveError')}</p>
        )}
        {group ? (
          <>
            <GroupHero group={group} groupCount={state.groups.length} onSwitch={() => setSwitcherOpen(true)} onOptions={() => setOptionsOpen(true)}
              onShare={share} onAddExpense={() => setEditor({ expense: null })} onClearExample={() => dispatch({ type: 'deleteGroup', id: group.id })} />
            <div className="mt-4">
              <Tabs tabs={tabs} active={tab} onChange={setTab} />
            </div>
            <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-4" key={`${group.id}-${tab}`}>
              {tab === 'expenses' && <ExpenseList group={group} onEdit={openExpense} onAdd={() => setEditor({ expense: null })} />}
              {tab === 'balances' && <Balances group={group} />}
              {tab === 'settle' && <SettleUp group={group} onMarkPaid={markPaid} />}
              {tab === 'stats' && <Stats group={group} />}
            </div>
          </>
        ) : (
          <section className="mx-auto mt-6 flex max-w-md flex-col items-center text-center animate-rise-in">
            <div className="scale-150"><Logo /></div>
            <h1 className="mt-8 text-3xl font-extrabold">{t('noGroupsTitle')}</h1>
            <p className="mt-2 text-muted">{t('noGroupsBody')}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-primary" onClick={() => setGroupForm('new')}><IconPlus size={18} /> {t('newGroup')}</button>
              <button type="button" className="btn-soft" onClick={() => fileRef.current?.click()}><IconUpload size={18} /> {t('importJson')}</button>
            </div>
          </section>
        )}
      </main>

      {group && tab === 'expenses' && (
        <button type="button" onClick={() => setEditor({ expense: null })} aria-label={t('addExpense')}
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-brand-ink shadow-pop transition active:scale-95 sm:hidden">
          <IconPlus size={26} />
        </button>
      )}

      <footer className="border-t border-line/60 px-4 py-6 text-center text-xs text-muted">
        {t('footerMade')} · <a className="underline decoration-line underline-offset-2 hover:text-ink" href="https://github.com/djatwz/splitly">GitHub</a>
      </footer>

      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImportFile} tabIndex={-1} aria-hidden="true" />

      {group && editor && (
        <ExpenseForm group={group} expense={editor.expense} onClose={() => setEditor(null)} onDelete={deleteExpense}
          onSave={(e) => { dispatch({ type: 'upsertExpense', groupId: group.id, expense: e }); setEditor(null); }} />
      )}
      {groupForm && (
        <GroupForm group={groupForm === 'edit' ? group : null} onClose={() => setGroupForm(null)}
          onSave={(d) => {
            if (groupForm === 'edit' && group) dispatch({ type: 'updateGroup', id: group.id, ...d });
            else dispatch({ type: 'addGroup', group: { id: uid(), ...d, expenses: [], createdAt: Date.now() } });
            setGroupForm(null);
            setTab('expenses');
          }} />
      )}
      <GroupSwitcher open={switcherOpen} onClose={() => setSwitcherOpen(false)} groups={state.groups} activeId={state.activeGroupId}
        onSelect={(id) => { dispatch({ type: 'setActive', id }); setTab('expenses'); }} onNew={() => setGroupForm('new')} onImport={() => fileRef.current?.click()} />
      <GroupOptions open={optionsOpen} onClose={() => setOptionsOpen(false)} onEdit={() => setGroupForm('edit')} onNew={() => setGroupForm('new')}
        onExport={exportGroup} onImport={() => fileRef.current?.click()} onDelete={deleteGroup} />
      <CopyFallback text={copyFallback} onClose={() => setCopyFallback(null)} />
      <ConfirmHost />
      <Toasts />
    </div>
  );
}
