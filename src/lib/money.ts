import type { Currency } from './types';

const DECIMALS: Record<Currency, number> = { COP: 0, USD: 2, EUR: 2, MXN: 2 };

export function currencyDecimals(currency: Currency): number {
  return DECIMALS[currency];
}

const formatterCache = new Map<string, Intl.NumberFormat>();

export function formatMoney(minor: number, currency: Currency, locale = 'en'): string {
  const d = currencyDecimals(currency);
  const key = `${locale}|${currency}`;
  let fmt = formatterCache.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
    formatterCache.set(key, fmt);
  }
  return fmt.format(minor / 10 ** d);
}

/** Formats minor units as a plain editable number string (no symbol, no grouping). */
export function toInputString(minor: number, currency: Currency): string {
  const d = currencyDecimals(currency);
  if (d === 0) return String(minor);
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const major = Math.floor(abs / 10 ** d);
  const frac = String(abs % 10 ** d).padStart(d, '0');
  return frac === '0'.repeat(d) ? `${sign}${major}` : `${sign}${major}.${frac}`;
}

function isValidGrouping(s: string, sep: string): boolean {
  const groups = s.split(sep);
  if (groups.length === 1) return /^\d+$/.test(s);
  const [first = '', ...rest] = groups;
  return /^\d{1,3}$/.test(first) && rest.every((g) => /^\d{3}$/.test(g));
}

/**
 * Parses a user-typed amount into integer minor units without float math.
 * Accepts "1234.5", "1,234.50", "1.234,50", "50.000" (thousands) and "12,5".
 * Returns null for anything that is not a valid non-negative amount.
 */
export function parseAmount(raw: string, currency: Currency): number | null {
  const d = currencyDecimals(currency);
  const s = raw.trim().replace(/[\s $€]/g, '');
  if (s === '' || !/^[\d.,]+$/.test(s)) return null;

  let intPart = s;
  let fracPart = '';
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');

  if (lastDot !== -1 && lastComma !== -1) {
    // Both present: the last one is the decimal separator.
    const decIdx = Math.max(lastDot, lastComma);
    const thousandSep = decIdx === lastDot ? ',' : '.';
    const head = s.slice(0, decIdx);
    if (!isValidGrouping(head, thousandSep)) return null;
    intPart = head.split(thousandSep).join('');
    fracPart = s.slice(decIdx + 1);
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? '.' : ',';
    const parts = s.split(sep);
    if (parts.length > 2) {
      // Several separators: must be thousands grouping.
      if (!isValidGrouping(s, sep)) return null;
      intPart = parts.join('');
    } else {
      const [a = '', b = ''] = parts;
      if (b.length === 3 && a.length > 0 && a.length <= 3) {
        // "50.000" or "1,500": thousands separator.
        intPart = a + b;
      } else {
        intPart = a;
        fracPart = b;
      }
    }
  }

  if (intPart === '') intPart = '0';
  if (!/^\d+$/.test(intPart) || (fracPart !== '' && !/^\d+$/.test(fracPart))) return null;
  if (fracPart.length > d) return null;

  const value = Number(intPart + fracPart.padEnd(d, '0'));
  if (!Number.isSafeInteger(value)) return null;
  return value;
}

/** Parses a percentage like "33.33" / "33,33" into basis points (1% = 100). */
export function parsePercent(raw: string): number | null {
  const s = raw.trim().replace(',', '.').replace('%', '');
  if (s === '' || !/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const [a = '0', b = ''] = s.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
}

/** Formats basis points as a short percentage string: 3333 -> "33.33", 5000 -> "50". */
export function formatPercent(bps: number): string {
  const whole = Math.floor(bps / 100);
  const frac = bps % 100;
  if (frac === 0) return String(whole);
  return `${whole}.${String(frac).padStart(2, '0')}`.replace(/0$/, '');
}
