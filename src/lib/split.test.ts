import { describe, expect, it } from 'vitest';
import {
  computeBalances,
  computeShares,
  computeStats,
  membersInUse,
  splitByPercent,
  splitEqual,
  validateSplit,
} from './split';
import type { Expense, Member } from './types';

const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

describe('splitEqual', () => {
  it('splits evenly when divisible', () => {
    expect(splitEqual(900, ['a', 'b', 'c'])).toEqual({ a: 300, b: 300, c: 300 });
  });

  it('gives leftover cents to the first members so the total is exact', () => {
    const r = splitEqual(1000, ['a', 'b', 'c']);
    expect(r).toEqual({ a: 334, b: 333, c: 333 });
    expect(sum(r)).toBe(1000);
  });

  it('handles totals smaller than the number of people', () => {
    expect(splitEqual(2, ['a', 'b', 'c'])).toEqual({ a: 1, b: 1, c: 0 });
  });

  it('returns empty for no members', () => {
    expect(splitEqual(100, [])).toEqual({});
  });

  it('always sums to the total (property check)', () => {
    for (let total = 1; total < 500; total += 7) {
      for (let n = 1; n <= 7; n++) {
        const ids = Array.from({ length: n }, (_, i) => `m${i}`);
        expect(sum(splitEqual(total, ids))).toBe(total);
      }
    }
  });
});

describe('splitByPercent', () => {
  it('splits by basis points', () => {
    expect(splitByPercent(10000, { a: 5000, b: 3000, c: 2000 })).toEqual({ a: 5000, b: 3000, c: 2000 });
  });

  it('uses largest remainder so the total is exact', () => {
    const r = splitByPercent(100, { a: 3333, b: 3333, c: 3334 });
    expect(sum(r)).toBe(100);
    expect(r).toEqual({ a: 33, b: 33, c: 34 });
  });

  it('never gives leftover to someone at 0%', () => {
    const r = splitByPercent(1, { a: 0, b: 5000, c: 5000 });
    expect(r.a).toBe(0);
    expect(sum(r)).toBe(1);
  });

  it('always sums to the total for awkward totals', () => {
    for (let total = 1; total < 2000; total += 13) {
      expect(sum(splitByPercent(total, { a: 1250, b: 3750, c: 3333, d: 1667 }))).toBe(total);
    }
  });
});

describe('validateSplit', () => {
  it('accepts a valid equal split', () => {
    expect(validateSplit(100, { mode: 'equal', values: { a: 1 } })).toBeNull();
  });

  it('rejects zero or invalid amounts', () => {
    expect(validateSplit(0, { mode: 'equal', values: { a: 1 } })).toEqual({ code: 'amountInvalid' });
    expect(validateSplit(1.5, { mode: 'equal', values: { a: 1 } })).toEqual({ code: 'amountInvalid' });
  });

  it('rejects no participants', () => {
    expect(validateSplit(100, { mode: 'equal', values: {} })).toEqual({ code: 'noParticipants' });
  });

  it('reports how far off exact amounts are', () => {
    expect(validateSplit(100, { mode: 'exact', values: { a: 30, b: 50 } })).toEqual({
      code: 'exactMismatch',
      diff: 20,
    });
    expect(validateSplit(100, { mode: 'exact', values: { a: 80, b: 50 } })).toEqual({
      code: 'exactMismatch',
      diff: -30,
    });
    expect(validateSplit(100, { mode: 'exact', values: { a: 50, b: 50 } })).toBeNull();
  });

  it('requires percentages to total 100%', () => {
    expect(validateSplit(100, { mode: 'percent', values: { a: 5000, b: 4000 } })).toEqual({
      code: 'percentMismatch',
      diff: 1000,
    });
    expect(validateSplit(100, { mode: 'percent', values: { a: 5000, b: 5000 } })).toBeNull();
  });

  it('rejects negative values', () => {
    expect(validateSplit(100, { mode: 'exact', values: { a: 150, b: -50 } })).toEqual({ code: 'negativeValue' });
  });
});

describe('computeShares', () => {
  it('dispatches by mode', () => {
    expect(computeShares(10, { mode: 'equal', values: { a: 1, b: 1 } })).toEqual({ a: 5, b: 5 });
    expect(computeShares(10, { mode: 'exact', values: { a: 7, b: 3 } })).toEqual({ a: 7, b: 3 });
    expect(computeShares(10, { mode: 'percent', values: { a: 7000, b: 3000 } })).toEqual({ a: 7, b: 3 });
  });
});

const members: Member[] = [
  { id: 'a', name: 'Ana' },
  { id: 'b', name: 'Ben' },
  { id: 'c', name: 'Caro' },
];

function exp(partial: Partial<Expense> & Pick<Expense, 'amount' | 'paidBy' | 'split'>): Expense {
  return {
    id: Math.random().toString(36),
    description: 'x',
    date: '2026-01-01',
    category: 'food',
    createdAt: 0,
    ...partial,
  };
}

describe('computeBalances', () => {
  it('nets paid minus owed and sums to zero', () => {
    const expenses = [
      exp({ amount: 300, paidBy: 'a', split: { mode: 'equal', values: { a: 1, b: 1, c: 1 } } }),
      exp({ amount: 100, paidBy: 'b', split: { mode: 'exact', values: { c: 100 } } }),
    ];
    const bal = computeBalances({ members, expenses });
    expect(bal).toEqual({ a: 200, b: 0, c: -200 });
    expect(sum(bal)).toBe(0);
  });

  it('settlement expenses reduce debt', () => {
    const expenses = [
      exp({ amount: 300, paidBy: 'a', split: { mode: 'equal', values: { a: 1, b: 1, c: 1 } } }),
      exp({ amount: 100, paidBy: 'b', category: 'settlement', split: { mode: 'exact', values: { a: 100 } } }),
    ];
    expect(computeBalances({ members, expenses })).toEqual({ a: 100, b: 0, c: -100 });
  });

  it('gives zero balances for an empty group', () => {
    expect(computeBalances({ members, expenses: [] })).toEqual({ a: 0, b: 0, c: 0 });
  });
});

describe('computeStats', () => {
  it('totals by category and person, ignoring settlements', () => {
    const expenses = [
      exp({ amount: 300, paidBy: 'a', category: 'food', split: { mode: 'equal', values: { a: 1, b: 1, c: 1 } } }),
      exp({ amount: 200, paidBy: 'b', category: 'fun', split: { mode: 'exact', values: { b: 50, c: 150 } } }),
      exp({ amount: 99, paidBy: 'c', category: 'settlement', split: { mode: 'exact', values: { a: 99 } } }),
    ];
    const s = computeStats({ members, expenses });
    expect(s.total).toBe(500);
    expect(s.count).toBe(2);
    expect(s.byCategory).toEqual({ food: 300, fun: 200 });
    expect(s.shareByMember).toEqual({ a: 100, b: 150, c: 250 });
    expect(s.paidByMember).toEqual({ a: 300, b: 200, c: 0 });
  });
});

describe('membersInUse', () => {
  it('includes payers and participants with a nonzero share', () => {
    const expenses = [exp({ amount: 100, paidBy: 'a', split: { mode: 'exact', values: { a: 100, b: 0 } } })];
    expect([...membersInUse(expenses)].sort()).toEqual(['a']);
  });
});
