export type Currency = 'COP' | 'USD' | 'EUR' | 'MXN';
export const CURRENCIES: Currency[] = ['COP', 'USD', 'EUR', 'MXN'];

export type Category = 'food' | 'transport' | 'lodging' | 'fun' | 'other' | 'settlement';
export type ExpenseCategory = Exclude<Category, 'settlement'>;
export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['food', 'transport', 'lodging', 'fun', 'other'];

export type SplitMode = 'equal' | 'exact' | 'percent';

export interface Member {
  id: string;
  name: string;
}

/**
 * How an expense is divided.
 * - equal:   `values` keys are the participating member ids (value is 1).
 * - exact:   `values` are amounts in minor units per member.
 * - percent: `values` are basis points per member (100% = 10000).
 */
export interface Split {
  mode: SplitMode;
  values: Record<string, number>;
}

export interface Expense {
  id: string;
  description: string;
  /** Amount in integer minor units of the group currency. */
  amount: number;
  paidBy: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  category: Category;
  split: Split;
  createdAt: number;
}

export interface Group {
  id: string;
  name: string;
  currency: Currency;
  members: Member[];
  expenses: Expense[];
  isExample?: boolean;
  createdAt: number;
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}
