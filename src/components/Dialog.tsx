import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useApp } from '../state/app';
import { IconX } from './Icons';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md';
}

/** Accessible modal built on native <dialog>: focus trap, Esc to close, bottom sheet on phones. */
export function Dialog({ open, onClose, title, children, footer, size = 'md' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { t } = useApp();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute('open', '');
      }
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 mt-auto w-full sm:m-auto sm:w-auto"
    >
      {open && (
        <div
          className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[1.6rem] bg-surface text-ink shadow-pop animate-sheet-in sm:rounded-[1.6rem] ${
            size === 'sm' ? 'sm:w-[400px]' : 'sm:w-[540px]'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line/70 px-5 py-3.5">
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
            <button type="button" className="icon-btn -mr-2" onClick={onClose} aria-label={t('close')}>
              <IconX />
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
          {footer && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 bg-surface px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
