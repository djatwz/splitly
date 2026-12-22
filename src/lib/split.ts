import type { Expense, Group, Split } from './types';

/** Divides `total` minor units equally; leftover units go to the first members in order. */
export function splitEqual(total: number, memberIds: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const n = memberIds.length;
  if (n === 0) return out;
  const base = Math.floor(total / n);
  let remainder = total - base * n;
  for (const id of memberIds) {
    out[id] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
  }
  return out;
}

/**
 * Divides `total` by basis points (10000 = 100%) using the largest-remainder
 * method so the shares always add up exactly to `total`.
 */
export function splitByPercent(total: number, bps: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  const rems: { id: string; rem: number; idx: number }[] = [];
  let assigned = 0;
  Object.keys(bps).forEach((id, idx) => {
    const raw = total * (bps[id] ?? 0);
    const share = Math.floor(raw / 10000);
    out[id] = share;
    assigned += share;
    rems.push({ id, rem: raw % 10000, idx });
  });
  let leftover = total - assigned;
  rems.sort((a, b) => b.rem - a.rem || a.idx - b.idx);
  for (const r of rems) {
    if (leftover <= 0) break;
    if ((bps[r.id] ?? 0) === 0) continue;
    out[r.id] = (out[r.id] ?? 0) + 1;
    leftover--;
  }
  return out;
}

export type SplitError =
  | { code: 'amountInvalid' }
  | { code: 'noParticipants' }
  | { code: 'negativeValue' }
  | { code: 'exactMismatch'; diff: number }
  | { code: 'percentMismatch'; diff: number };

/** Validates a split against the expense total. Returns null when valid. */
export function validateSplit(total: number, split: Split): SplitError | null {
  if (!Number.isSafeInteger(total) || total <= 0) return { code: 'amountInvalid' };
  const entries = Object.entries(split.values);
  if (entries.length === 0) return { code: 'noParticipants' };
  if (entries.some(([, v]) => !Number.isSafeInteger(v) || v < 0)) return { code: 'negativeValue' };
  const sum = entries.reduce((s, [, v]) => s + v, 0);
  if (split.mode === 'exact' && sum !== total) return { code: 'exactMismatch', diff: total - sum };
  if (split.mode === 'percent' && sum !== 10000) return { code: 'percentMismatch', diff: 10000 - sum };
  return null;
}

/** Computes how much each member owes for an expense, in minor units. */
export function computeShares(total: number, split: Split): Record<string, number> {
  switch (split.mode) {
    case 'equal':
      return splitEqual(total, Object.keys(split.values));
    case 'exact':
      return { ...split.values };
    case 'percent':
      return splitByPercent(total, split.values);
  }
}

/**
 * Net balance per member: positive = is owed money, negative = owes money.
 * Always sums to exactly zero for valid expenses.
 */
export function computeBalances(group: Pick<Group, 'members' | 'expenses'>): Record<string, number> {
  const bal: Record<string, number> = {};
  for (const m of group.members) bal[m.id] = 0;
  for (const e of group.expenses) {
    bal[e.paidBy] = (bal[e.paidBy] ?? 0) + e.amount;
    for (const [id, share] of Object.entries(computeShares(e.amount, e.split))) {
      bal[id] = (bal[id] ?? 0) - share;
    }
  }
  return bal;
}

export function isSettlement(e: Pick<Expense, 'category'>): boolean {
  return e.category === 'settlement';
}

export interface GroupStats {
  total: number;
  count: number;
  byCategory: Record<string, number>;
  /** What each member consumed (their share of real expenses). */
  shareByMember: Record<string, number>;
  /** What each member paid for real expenses (settlements excluded). */
  paidByMember: Record<string, number>;
}

export function computeStats(group: Pick<Group, 'members' | 'expenses'>): GroupStats {
  const stats: GroupStats = { total: 0, count: 0, byCategory: {}, shareByMember: {}, paidByMember: {} };
  for (const m of group.members) {
    stats.shareByMember[m.id] = 0;
    stats.paidByMember[m.id] = 0;
  }
  for (const e of group.expenses) {
    if (isSettlement(e)) continue;
    stats.count++;
    stats.total += e.amount;
    stats.byCategory[e.category] = (stats.byCategory[e.category] ?? 0) + e.amount;
    stats.paidByMember[e.paidBy] = (stats.paidByMember[e.paidBy] ?? 0) + e.amount;
    for (const [id, share] of Object.entries(computeShares(e.amount, e.split))) {
      stats.shareByMember[id] = (stats.shareByMember[id] ?? 0) + share;
    }
  }
  return stats;
}

/** Ids of members referenced by any expense (they cannot be removed safely). */
export function membersInUse(expenses: Expense[]): Set<string> {
  const used = new Set<string>();
  for (const e of expenses) {
    used.add(e.paidBy);
    for (const [id, v] of Object.entries(e.split.values)) {
      if (e.split.mode === 'equal' || v > 0) used.add(id);
    }
  }
  return used;
}
