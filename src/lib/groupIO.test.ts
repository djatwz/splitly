import { describe, expect, it } from 'vitest';
import { parseGroup, parseGroupJson, serializeGroup } from './groupIO';
import { makeT } from './i18n';
import { createSampleGroup } from './sample';
import { computeBalances } from './split';
import { buildSummary } from './summary';

describe('group import/export', () => {
  it('round-trips a group through JSON', () => {
    const g = createSampleGroup('en');
    const parsed = parseGroupJson(serializeGroup(g));
    expect(parsed).not.toBeNull();
    expect(parsed!.name).toBe(g.name);
    expect(parsed!.expenses).toHaveLength(g.expenses.length);
    expect(parsed!.isExample).toBeUndefined();
  });

  it('rejects invalid JSON and wrong shapes', () => {
    expect(parseGroupJson('not json')).toBeNull();
    expect(parseGroupJson('{}')).toBeNull();
    expect(parseGroup({ id: 'x', name: 'X', currency: 'GBP', members: [], expenses: [] })).toBeNull();
  });

  it('rejects expenses whose split does not add up', () => {
    const g = createSampleGroup('en');
    const bad = structuredClone(g);
    bad.expenses[0]!.split = { mode: 'exact', values: { 'ex-ana': 1 } };
    expect(parseGroup(bad)).toBeNull();
  });

  it('rejects expenses paid by unknown members', () => {
    const bad = structuredClone(createSampleGroup('en'));
    bad.expenses[0]!.paidBy = 'ghost';
    expect(parseGroup(bad)).toBeNull();
  });
});

describe('sample group', () => {
  it('has balances that sum to zero', () => {
    const bal = computeBalances(createSampleGroup('es'));
    expect(Object.values(bal).reduce((a, b) => a + b, 0)).toBe(0);
  });
});

describe('buildSummary', () => {
  it('produces a readable plain-text summary', () => {
    const g = createSampleGroup('en');
    const text = buildSummary(g, makeT('en'), 'en-US');
    expect(text).toContain('Trip to Cartagena');
    expect(text).toContain('Total spent:');
    expect(text).toContain('→');
    expect(text).not.toContain('{');
  });

  it('says everyone is settled when balances are zero', () => {
    const g = { ...createSampleGroup('es'), expenses: [] };
    expect(buildSummary(g, makeT('es'), 'es-CO')).toContain('paz y salvo');
  });
});
