import { describe, expect, it } from 'vitest';
import { formatMoney, formatPercent, parseAmount, parsePercent, toInputString } from './money';

describe('parseAmount', () => {
  it('parses plain numbers into minor units', () => {
    expect(parseAmount('12', 'USD')).toBe(1200);
    expect(parseAmount('12.5', 'USD')).toBe(1250);
    expect(parseAmount('12.05', 'USD')).toBe(1205);
    expect(parseAmount('0.1', 'EUR')).toBe(10);
  });

  it('avoids float errors', () => {
    expect(parseAmount('0.29', 'USD')).toBe(29);
    expect(parseAmount('1.13', 'USD')).toBe(113);
    expect(parseAmount('19.99', 'MXN')).toBe(1999);
  });

  it('accepts comma decimals', () => {
    expect(parseAmount('12,5', 'EUR')).toBe(1250);
    expect(parseAmount('1.234,56', 'EUR')).toBe(123456);
  });

  it('accepts thousands separators', () => {
    expect(parseAmount('1,234.56', 'USD')).toBe(123456);
    expect(parseAmount('50.000', 'COP')).toBe(50000);
    expect(parseAmount('1.250.000', 'COP')).toBe(1250000);
    expect(parseAmount('1,500', 'USD')).toBe(150000);
  });

  it('treats COP as whole pesos', () => {
    expect(parseAmount('48000', 'COP')).toBe(48000);
    expect(parseAmount('12,5', 'COP')).toBeNull();
  });

  it('rejects junk', () => {
    expect(parseAmount('', 'USD')).toBeNull();
    expect(parseAmount('abc', 'USD')).toBeNull();
    expect(parseAmount('-5', 'USD')).toBeNull();
    expect(parseAmount('1.2.3', 'USD')).toBeNull();
    expect(parseAmount('1.234', 'USD')).toBe(123400);
    expect(parseAmount('12.345', 'USD')).toBe(1234500);
    expect(parseAmount('1234.567', 'USD')).toBeNull();
  });

  it('tolerates currency symbols and spaces', () => {
    expect(parseAmount(' $ 25 ', 'USD')).toBe(2500);
    expect(parseAmount('€9,99', 'EUR')).toBe(999);
  });
});

describe('toInputString', () => {
  it('round-trips with parseAmount', () => {
    for (const v of [0, 1, 99, 100, 1205, 123456]) {
      expect(parseAmount(toInputString(v, 'USD'), 'USD')).toBe(v);
    }
    expect(toInputString(1250, 'USD')).toBe('12.50');
    expect(toInputString(1200, 'USD')).toBe('12');
    expect(toInputString(48000, 'COP')).toBe('48000');
  });
});

describe('formatMoney', () => {
  it('formats COP without decimals', () => {
    expect(formatMoney(48000, 'COP', 'en-US')).toMatch(/48,000$/);
    expect(formatMoney(48000, 'COP', 'en-US')).not.toMatch(/\.00/);
  });

  it('formats USD with two decimals', () => {
    expect(formatMoney(1205, 'USD', 'en-US')).toBe('$12.05');
  });
});

describe('percent helpers', () => {
  it('parses percentages to basis points', () => {
    expect(parsePercent('50')).toBe(5000);
    expect(parsePercent('33.33')).toBe(3333);
    expect(parsePercent('12,5')).toBe(1250);
    expect(parsePercent('abc')).toBeNull();
    expect(parsePercent('1.234')).toBeNull();
  });

  it('formats basis points', () => {
    expect(formatPercent(5000)).toBe('50');
    expect(formatPercent(3333)).toBe('33.33');
    expect(formatPercent(1250)).toBe('12.5');
  });
});
