import type { Translate } from './i18n';
import { formatMoney } from './money';
import { settleUp } from './settle';
import { computeBalances, computeStats } from './split';
import type { Group } from './types';

/** Builds a plain-text summary that reads well when pasted into WhatsApp. */
export function buildSummary(group: Group, t: Translate, locale: string): string {
  const money = (n: number) => formatMoney(n, group.currency, locale);
  const name = (id: string) => group.members.find((m) => m.id === id)?.name ?? '?';
  const stats = computeStats(group);
  const balances = computeBalances(group);
  const transfers = settleUp(balances, group.members.map((m) => m.id));

  const lines: string[] = [];
  lines.push(`*${t('summaryHeader', { name: group.name })}*`);
  lines.push(t('summaryTotal', { amount: money(stats.total), count: stats.count }));
  lines.push('');
  lines.push(`*${t('summaryBalances')}*`);
  for (const m of group.members) {
    const b = balances[m.id] ?? 0;
    if (b > 0) lines.push(`• ${m.name} ${t('summaryGetsBack')} ${money(b)}`);
    else if (b < 0) lines.push(`• ${m.name} ${t('summaryOwes')} ${money(-b)}`);
    else lines.push(`• ${m.name} ${t('summaryEven')}`);
  }
  lines.push('');
  if (transfers.length === 0) {
    lines.push(t('summaryAllSettled'));
  } else {
    lines.push(`*${t('summaryTransfers')}*`);
    for (const tr of transfers) {
      lines.push(`• ${name(tr.from)} → ${name(tr.to)}: ${money(tr.amount)}`);
    }
  }
  lines.push('');
  lines.push(`_${t('summaryFooter')}_`);
  return lines.join('\n');
}
