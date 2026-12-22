import type { ReactNode } from 'react';
import { useApp } from '../state/app';
import { Dialog } from './Dialog';
import { IconDownload, IconPencil, IconPlus, IconTrash, IconUpload } from './Icons';

interface Props {
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onNew: () => void;
  onExport: () => void;
  onImport: () => void;
  onDelete: () => void;
}

export function GroupOptions({ open, onClose, onEdit, onNew, onExport, onImport, onDelete }: Props) {
  const { t } = useApp();
  const item = (icon: ReactNode, label: string, fn: () => void, danger = false) => (
    <li>
      <button
        type="button"
        onClick={() => {
          onClose();
          fn();
        }}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left font-semibold transition ${
          danger ? 'text-owes hover:bg-owes-soft' : 'hover:bg-sunken'
        }`}
      >
        {icon}
        {label}
      </button>
    </li>
  );
  return (
    <Dialog open={open} onClose={onClose} title={t('groupMenu')} size="sm">
      <ul className="-mx-2 flex flex-col gap-0.5">
        {item(<IconPencil />, t('editGroup'), onEdit)}
        {item(<IconPlus />, t('newGroup'), onNew)}
        {item(<IconDownload />, t('exportJson'), onExport)}
        {item(<IconUpload />, t('importJson'), onImport)}
        {item(<IconTrash />, t('deleteGroup'), onDelete, true)}
      </ul>
    </Dialog>
  );
}

export function CopyFallback({ text, onClose }: { text: string | null; onClose: () => void }) {
  const { t } = useApp();
  return (
    <Dialog open={text !== null} onClose={onClose} title={t('copyManualTitle')}>
      <label htmlFor="copy-fallback" className="sr-only">
        {t('copyManualTitle')}
      </label>
      <textarea
        id="copy-fallback"
        readOnly
        value={text ?? ''}
        rows={12}
        className="input min-h-[260px] py-3 font-mono text-sm"
        onFocus={(e) => e.currentTarget.select()}
        autoFocus
      />
      <p className="mt-2 text-sm text-muted">{t('copyFailed')}</p>
    </Dialog>
  );
}
