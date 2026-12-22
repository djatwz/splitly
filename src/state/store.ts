import { useEffect, useReducer, useState } from 'react';
import type { Lang } from '../lib/i18n';
import { createSampleGroup } from '../lib/sample';
import { loadState, saveState, type PersistedState } from '../lib/storage';
import type { Currency, Expense, Group, Member } from '../lib/types';
import { uid } from '../lib/util';

export type Action =
  | { type: 'addGroup'; group: Group }
  | { type: 'updateGroup'; id: string; name: string; currency: Currency; members: Member[] }
  | { type: 'deleteGroup'; id: string }
  | { type: 'setActive'; id: string }
  | { type: 'upsertExpense'; groupId: string; expense: Expense }
  | { type: 'deleteExpense'; groupId: string; expenseId: string }
  | { type: 'importGroup'; group: Group };

function mapGroup(state: PersistedState, id: string, fn: (g: Group) => Group): PersistedState {
  return { ...state, groups: state.groups.map((g) => (g.id === id ? fn(g) : g)) };
}

export function reducer(state: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'addGroup':
      return { groups: [...state.groups, action.group], activeGroupId: action.group.id };
    case 'updateGroup':
      return mapGroup(state, action.id, (g) => ({
        ...g,
        name: action.name,
        currency: g.expenses.length > 0 ? g.currency : action.currency,
        members: action.members,
      }));
    case 'deleteGroup': {
      const groups = state.groups.filter((g) => g.id !== action.id);
      const activeGroupId =
        state.activeGroupId === action.id ? (groups[groups.length - 1]?.id ?? null) : state.activeGroupId;
      return { groups, activeGroupId };
    }
    case 'setActive':
      return { ...state, activeGroupId: action.id };
    case 'upsertExpense':
      return mapGroup(state, action.groupId, (g) => {
        const exists = g.expenses.some((e) => e.id === action.expense.id);
        return {
          ...g,
          expenses: exists
            ? g.expenses.map((e) => (e.id === action.expense.id ? action.expense : e))
            : [...g.expenses, action.expense],
        };
      });
    case 'deleteExpense':
      return mapGroup(state, action.groupId, (g) => ({
        ...g,
        expenses: g.expenses.filter((e) => e.id !== action.expenseId),
      }));
    case 'importGroup': {
      // Never overwrite silently: imported groups always get a fresh id.
      const group: Group = { ...action.group, id: uid(), isExample: false };
      return { groups: [...state.groups, group], activeGroupId: group.id };
    }
  }
}

function initState(lang: Lang): PersistedState {
  const saved = loadState();
  if (saved) {
    const activeGroupId = saved.groups.some((g) => g.id === saved.activeGroupId)
      ? saved.activeGroupId
      : (saved.groups[0]?.id ?? null);
    return { ...saved, activeGroupId };
  }
  const sample = createSampleGroup(lang);
  return { groups: [sample], activeGroupId: sample.id };
}

export function useStore(lang: Lang) {
  const [state, dispatch] = useReducer(reducer, lang, initState);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    // Save on first render too, so the example group survives a reload.
    setSaveFailed(!saveState(state));
  }, [state]);

  const activeGroup = state.groups.find((g) => g.id === state.activeGroupId) ?? null;
  return { state, dispatch, activeGroup, saveFailed };
}
