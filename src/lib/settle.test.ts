import { describe, expect, it } from 'vitest';
import { settleUp } from './settle';
import type { Transfer } from './types';

function apply(balances: Record<string, number>, transfers: Transfer[]) {
  const out = { ...balances };
  for (const t of transfers) {
    out[t.from] = (out[t.from] ?? 0) + t.amount;
    out[t.to] = (out[t.to] ?? 0) - t.amount;
  }
  return out;
}

describe('settleUp', () => {
  it('returns nothing when everyone is even', () => {
    expect(settleUp({ a: 0, b: 0 })).toEqual([]);
    expect(settleUp({})).toEqual([]);
  });

  it('handles a single debt', () => {
    expect(settleUp({ a: 500, b: -500 })).toEqual([{ from: 'b', to: 'a', amount: 500 }]);
  });

  it('matches the largest debtor with the largest creditor first', () => {
    const t = settleUp({ a: 700, b: 300, c: -600, d: -400 });
    expect(t[0]).toEqual({ from: 'c', to: 'a', amount: 600 });
    expect(t).toHaveLength(3);
  });

  it('clears all balances exactly', () => {
    const balances = { a: 1234, b: -333, c: -901, d: 0, e: 450, f: -450 };
    const result = apply(balances, settleUp(balances));
    expect(Object.values(result).every((v) => v === 0)).toBe(true);
  });

  it('uses at most n-1 transfers', () => {
    const balances = { a: 100, b: 200, c: 300, d: -150, e: -250, f: -200 };
    const t = settleUp(balances);
    expect(t.length).toBeLessThanOrEqual(5);
    expect(t.every((x) => x.amount > 0)).toBe(true);
  });

  it('finds the one-transfer solution when amounts pair up', () => {
    const t = settleUp({ a: 300, b: -100, c: -200 });
    expect(t).toEqual([
      { from: 'c', to: 'a', amount: 200 },
      { from: 'b', to: 'a', amount: 100 },
    ]);
  });

  it('breaks ties using member order for stable output', () => {
    expect(settleUp({ b: 100, a: 100, c: -100, d: -100 }, ['a', 'b', 'c', 'd'])).toEqual([
      { from: 'c', to: 'a', amount: 100 },
      { from: 'd', to: 'b', amount: 100 },
    ]);
  });

  it('does not mutate the input', () => {
    const balances = { a: 50, b: -50 };
    settleUp(balances);
    expect(balances).toEqual({ a: 50, b: -50 });
  });

  it('settles random zero-sum groups (property check)', () => {
    let seed = 42;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let run = 0; run < 200; run++) {
      const n = 2 + Math.floor(rand() * 8);
      const balances: Record<string, number> = {};
      let total = 0;
      for (let i = 0; i < n - 1; i++) {
        const v = Math.floor(rand() * 200001) - 100000;
        balances[`m${i}`] = v;
        total += v;
      }
      balances[`m${n - 1}`] = -total;
      const transfers = settleUp(balances);
      expect(transfers.length).toBeLessThanOrEqual(n - 1);
      const after = apply(balances, transfers);
      expect(Object.values(after).every((v) => v === 0)).toBe(true);
    }
  });
});
