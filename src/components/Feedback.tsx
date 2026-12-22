import { useApp } from '../state/app';
import { Dialog } from './Dialog';
import { IconAlert, IconCheck } from './Icons';

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      {toasts.map((x) => (
        <div
          key={x.id}
          className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold shadow-pop animate-rise-in ${
            x.tone === 'error' ? 'bg-owes text-white' : 'bg-ink text-bg'
          }`}
        >
          {x.tone === 'error' ? <IconAlert size={18} /> : <IconCheck size={18} />}
          {x.message}
        </div>
      ))}
    </div>
  );
}

export function ConfirmHost() {
  const { pendingConfirm, resolveConfirm, t } = useApp();
  return (
    <Dialog
      open={!!pendingConfirm}
      onClose={() => resolveConfirm(false)}
      title={pendingConfirm?.title ?? ''}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={() => resolveConfirm(false)}>
            {t('cancel')}
          </button>
          <button
            type="button"
            autoFocus
            className={pendingConfirm?.danger ? 'btn bg-owes text-white hover:brightness-110' : 'btn-primary'}
            onClick={() => resolveConfirm(true)}
          >
            {pendingConfirm?.confirmLabel}
          </button>
        </>
      }
    >
      {pendingConfirm?.body && <p className="text-muted">{pendingConfirm.body}</p>}
    </Dialog>
  );
}

const AVATAR_TONES = ['#0e7044', '#c47a12', '#3a86d0', '#d0496b', '#6c5aa8', '#2a8a8a', '#a0562a'];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const tone = AVATAR_TONES[hash(name) % AVATAR_TONES.length];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white ring-2 ring-surface"
      style={{ width: size, height: size, background: tone, fontSize: size * 0.4 }}
    >
      {initials || '?'}
    </span>
  );
}
