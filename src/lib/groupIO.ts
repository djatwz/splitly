import { CURRENCIES, type Category, type Expense, type Group, type Member, type SplitMode } from './types';
import { validateSplit } from './split';

const CATEGORIES: Category[] = ['food', 'transport', 'lodging', 'fun', 'other', 'settlement'];
const MODES: SplitMode[] = ['equal', 'exact', 'percent'];

export interface GroupFile {
  app: 'splitly';
  version: 1;
  exportedAt: string;
  group: Group;
}

export function serializeGroup(group: Group): string {
  const { isExample: _ignored, ...rest } = group;
  const file: GroupFile = { app: 'splitly', version: 1, exportedAt: new Date().toISOString(), group: rest };
  return JSON.stringify(file, null, 2);
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseMember(v: unknown): Member | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.name !== 'string') return null;
  const name = v.name.trim().slice(0, 40);
  if (!v.id || !name) return null;
  return { id: v.id, name };
}

function parseExpense(v: unknown, memberIds: Set<string>): Expense | null {
  if (!isObj(v)) return null;
  const { id, description, amount, paidBy, date, category, split, createdAt } = v;
  if (typeof id !== 'string' || typeof description !== 'string') return null;
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0) return null;
  if (typeof paidBy !== 'string' || !memberIds.has(paidBy)) return null;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (typeof category !== 'string' || !CATEGORIES.includes(category as Category)) return null;
  if (!isObj(split) || !MODES.includes(split.mode as SplitMode) || !isObj(split.values)) return null;
  const values: Record<string, number> = {};
  for (const [k, val] of Object.entries(split.values)) {
    if (!memberIds.has(k) || typeof val !== 'number') return null;
    values[k] = val;
  }
  const parsedSplit = { mode: split.mode as SplitMode, values };
  if (validateSplit(amount, parsedSplit)) return null;
  return {
    id,
    description: description.slice(0, 120),
    amount,
    paidBy,
    date,
    category: category as Category,
    split: parsedSplit,
    createdAt: typeof createdAt === 'number' ? createdAt : Date.now(),
  };
}

/** Validates untrusted JSON (a file or a bare group) and returns a clean Group, or null. */
export function parseGroup(raw: unknown): Group | null {
  const g = isObj(raw) && isObj(raw.group) ? raw.group : raw;
  if (!isObj(g)) return null;
  if (typeof g.id !== 'string' || typeof g.name !== 'string' || !g.name.trim()) return null;
  if (!CURRENCIES.includes(g.currency as Group['currency'])) return null;
  if (!Array.isArray(g.members) || !Array.isArray(g.expenses)) return null;
  const members: Member[] = [];
  for (const m of g.members) {
    const pm = parseMember(m);
    if (!pm || members.some((x) => x.id === pm.id)) return null;
    members.push(pm);
  }
  const ids = new Set(members.map((m) => m.id));
  const expenses: Expense[] = [];
  for (const e of g.expenses) {
    const pe = parseExpense(e, ids);
    if (!pe) return null;
    expenses.push(pe);
  }
  return {
    id: g.id,
    name: g.name.trim().slice(0, 60),
    currency: g.currency as Group['currency'],
    members,
    expenses,
    createdAt: typeof g.createdAt === 'number' ? g.createdAt : Date.now(),
  };
}

export function parseGroupJson(text: string): Group | null {
  try {
    return parseGroup(JSON.parse(text));
  } catch {
    return null;
  }
}
