import { formatMoney } from '../lib/money';
import { computeStats } from '../lib/split';
import type { Group } from '../lib/types';
import { useApp } from '../state/app';
import { Dialog } from './Dialog';
import { IconCheck, IconPlus, IconUpload } from './Icons';

interface Props {
  open: boolean;
  onClose: () => void;
  groups: Group[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onImport: () => void;
}

export function GroupSwitcher({ open, onClose, groups, activeId, onSelect, onNew, onImport }: Props) {
  const { t, locale } = useApp();
  return (
    <Dialog open={open} onClose={onClose} title={t('yourGroups')}>
      <ul className="-mx-2 flex flex-col gap-1">
        {groups.map((g) => {
          const active = g.id === activeId;
          const total = computeStats(g).total;
          return (
            <li key={g.id}>
              <button
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => {
                  onSelect(g.id);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-sunken ${
                  active ? 'bg-mint-soft' : ''
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{g.name}</span>
                    {g.isExample && <span className="chip bg-sun/25 py-0.5">{t('example')}</span>}
                  </span>
                  <span className="text-sm text-muted">
                    {t('memberCount', { count: g.members.length })} · {formatMoney(total, g.currency, locale)}
                  </span>
                </span>
                {active && <IconCheck className="text-brand" />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            onClose();
            onNew();
          }}
        >
          <IconPlus size={18} /> {t('newGroup')}
        </button>
        <button
          type="button"
          className="btn-soft"
          onClick={() => {
            onClose();
            onImport();
          }}
        >
          <IconUpload size={18} /> {t('importJson')}
        </button>
      </div>
    </Dialog>
  );
}
