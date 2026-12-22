import { useApp } from '../state/app';
import { IconMoon, IconSun } from './Icons';

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="rgb(var(--brand))" />
        <path d="M32 12a20 20 0 1 0 0 40z" fill="rgb(var(--mint))" className="dark:fill-[rgb(var(--brand-ink))]" />
        <path d="M35 12.2A20 20 0 0 1 35 51.8z" fill="rgb(var(--sun))" />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-tight">Splitly</span>
    </span>
  );
}

export function Header() {
  const { t, lang, setLang, dark, toggleTheme } = useApp();
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
        <a href="./" className="rounded-lg" aria-label="Splitly">
          <Logo />
        </a>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn-ghost h-11 min-h-0 px-3 font-display tracking-wide"
            onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
            aria-label={lang === 'en' ? t('switchToSpanish') : t('switchToEnglish')}
            title={lang === 'en' ? t('switchToSpanish') : t('switchToEnglish')}
          >
            <span className={lang === 'en' ? 'text-ink' : 'text-muted'}>EN</span>
            <span className="text-line" aria-hidden="true">/</span>
            <span className={lang === 'es' ? 'text-ink' : 'text-muted'}>ES</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={dark ? t('themeToLight') : t('themeToDark')}
            title={dark ? t('themeToLight') : t('themeToDark')}
          >
            {dark ? <IconSun /> : <IconMoon />}
          </button>
        </div>
      </div>
    </header>
  );
}
