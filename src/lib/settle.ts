import type { Transfer } from './types';

interface Party {
  id: string;
  amount: number;
}

/**
 * Greedy settle-up: repeatedly matches the largest creditor with the largest
 * debtor and transfers the smaller of the two amounts. Every step zeroes out
 * at least one person, so it produces at most n - 1 transfers. Ties are broken
 * by `order` (member order) so the output is stable.
 *
 * @param balances net balances in minor units (positive = is owed). Should sum to 0.
 * @param order optional member order used for deterministic tie-breaking.
 */
export function settleUp(balances: Record<string, number>, order?: string[]): Transfer[] {
  const ids = order ?? Object.keys(balances);
  const rank = new Map(ids.map((id, i) => [id, i] as const));
  const cmp = (a: Party, b: Party) =>
    b.amount - a.amount || (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity);

  const creditors: Party[] = [];
  const debtors: Party[] = [];
  for (const [id, amount] of Object.entries(balances)) {
    if (amount > 0) creditors.push({ id, amount });
    else if (amount < 0) debtors.push({ id, amount: -amount });
  }

  const transfers: Transfer[] = [];
  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort(cmp);
    debtors.sort(cmp);
    const c = creditors[0]!;
    const d = debtors[0]!;
    const amount = Math.min(c.amount, d.amount);
    transfers.push({ from: d.id, to: c.id, amount });
    c.amount -= amount;
    d.amount -= amount;
    if (c.amount === 0) creditors.shift();
    if (d.amount === 0) debtors.shift();
  }
  return transfers;
}
