import type { Lang } from './i18n';
import type { Group } from './types';
import { daysAgo } from './util';

/** A realistic example group so the app never opens empty. */
export function createSampleGroup(lang: Lang): Group {
  const es = lang === 'es';
  const now = Date.now();
  const ana = 'ex-ana';
  const ben = 'ex-ben';
  const caro = 'ex-caro';
  const diego = 'ex-diego';
  const all = { [ana]: 1, [ben]: 1, [caro]: 1, [diego]: 1 };
  return {
    id: 'example-cartagena',
    name: es ? 'Viaje a Cartagena' : 'Trip to Cartagena',
    currency: 'COP',
    isExample: true,
    createdAt: now,
    members: [
      { id: ana, name: 'Ana' },
      { id: ben, name: 'Ben' },
      { id: caro, name: 'Caro' },
      { id: diego, name: 'Diego' },
    ],
    expenses: [
      {
        id: 'ex-1',
        description: es ? 'Apartamento en Getsemaní (3 noches)' : 'Apartment in Getsemaní (3 nights)',
        amount: 1_260_000,
        paidBy: ana,
        date: daysAgo(4),
        category: 'lodging',
        split: { mode: 'equal', values: all },
        createdAt: now - 5000,
      },
      {
        id: 'ex-2',
        description: es ? 'Taxi desde el aeropuerto' : 'Taxi from the airport',
        amount: 48_000,
        paidBy: diego,
        date: daysAgo(4),
        category: 'transport',
        split: { mode: 'equal', values: all },
        createdAt: now - 4000,
      },
      {
        id: 'ex-3',
        description: es ? 'Cena de ceviche' : 'Ceviche dinner',
        amount: 312_000,
        paidBy: ben,
        date: daysAgo(3),
        category: 'food',
        split: { mode: 'exact', values: { [ana]: 70_000, [ben]: 92_000, [caro]: 65_000, [diego]: 85_000 } },
        createdAt: now - 3000,
      },
      {
        id: 'ex-4',
        description: es ? 'Lancha a Islas del Rosario' : 'Boat to Rosario Islands',
        amount: 600_000,
        paidBy: caro,
        date: daysAgo(2),
        category: 'fun',
        split: { mode: 'percent', values: { [ana]: 2500, [ben]: 2500, [caro]: 2500, [diego]: 2500 } },
        createdAt: now - 2000,
      },
      {
        id: 'ex-5',
        description: es ? 'Mercado y frutas' : 'Groceries & fruit',
        amount: 87_500,
        paidBy: ana,
        date: daysAgo(1),
        category: 'food',
        split: { mode: 'equal', values: { [ana]: 1, [caro]: 1, [diego]: 1 } },
        createdAt: now - 1000,
      },
    ],
  };
}
