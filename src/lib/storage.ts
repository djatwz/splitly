import { parseGroup } from './groupIO';
import type { Lang } from './i18n';
import type { Group } from './types';

const STATE_KEY = 'splitly:v1';
const LANG_KEY = 'splitly:lang';
const THEME_KEY = 'splitly:theme';

export interface PersistedState {
  groups: Group[];
  activeGroupId: string | null;
}

export function loadState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return null;
    const d = data as { groups?: unknown; activeGroupId?: unknown };
    if (!Array.isArray(d.groups)) return null;
    const groups: Group[] = [];
    for (const g of d.groups) {
      const parsed = parseGroup(g);
      if (parsed) {
        if (typeof g === 'object' && g && (g as { isExample?: unknown }).isExample === true) parsed.isExample = true;
        groups.push(parsed);
      }
    }
    return { groups, activeGroupId: typeof d.activeGroupId === 'string' ? d.activeGroupId : null };
  } catch {
    return null;
  }
}

/** Returns false when the browser refused to save (private mode, quota, ...). */
export function saveState(state: PersistedState): boolean {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadLang(): Lang | null {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === 'en' || v === 'es' ? v : null;
  } catch {
    return null;
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
}

export type ThemePref = 'light' | 'dark' | null;

export function loadTheme(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}
