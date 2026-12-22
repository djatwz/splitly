import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { detectLang, localeFor, makeT, type Lang, type Translate } from '../lib/i18n';
import { loadLang, loadTheme, saveLang, saveTheme } from '../lib/storage';

interface Toast {
  id: number;
  message: string;
  tone: 'ok' | 'error';
}

export interface ConfirmOptions {
  title: string;
  body?: string;
  confirmLabel: string;
  danger?: boolean;
}

interface AppContextValue {
  lang: Lang;
  locale: string;
  t: Translate;
  setLang: (l: Lang) => void;
  dark: boolean;
  toggleTheme: () => void;
  toast: (message: string, tone?: Toast['tone']) => void;
  toasts: Toast[];
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  pendingConfirm: (ConfirmOptions & { resolve: (v: boolean) => void }) | null;
  resolveConfirm: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function systemDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => loadLang() ?? detectLang(navigator.language));
  const [themePref, setThemePref] = useState(loadTheme);
  const [sysDark, setSysDark] = useState(systemDark);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<AppContextValue['pendingConfirm']>(null);
  const toastId = useRef(0);

  const dark = themePref ? themePref === 'dark' : sysDark;

  // Follow system changes while the user hasn't picked a theme.
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return;
    }
    const onChange = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((m) => m.setAttribute('content', dark ? '#0b1511' : '#f6f4ec'));
  }, [dark]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    saveLang(l);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = dark ? 'light' : 'dark';
    setThemePref(next);
    saveTheme(next);
  }, [dark]);

  const toast = useCallback((message: string, tone: Toast['tone'] = 'ok') => {
    const id = ++toastId.current;
    setToasts((ts) => [...ts.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3800);
  }, []);

  const confirm = useCallback(
    (opts: ConfirmOptions) => new Promise<boolean>((resolve) => setPendingConfirm({ ...opts, resolve })),
    [],
  );

  const resolveConfirm = useCallback(
    (v: boolean) => {
      pendingConfirm?.resolve(v);
      setPendingConfirm(null);
    },
    [pendingConfirm],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      locale: localeFor(lang),
      t: makeT(lang),
      setLang,
      dark,
      toggleTheme,
      toast,
      toasts,
      confirm,
      pendingConfirm,
      resolveConfirm,
    }),
    [lang, setLang, dark, toggleTheme, toast, toasts, confirm, pendingConfirm, resolveConfirm],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
