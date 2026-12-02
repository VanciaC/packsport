import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { CountUp } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import type { HistoryPeriod } from '../model/cardPeriod';
import type { HistorySummary as Summary } from '../model/cardHistory';
import type { ProgressEntry } from '../model/progress';
import { ProgressView } from './ProgressView';

/**
 * The top of the card history (US-18), a panel like the others: the matches of the period, the
 * average and best match rating side by side, then the ratings match after match, the same
 * chart and legend as "Ma progression" on the home page.
 */
export function HistorySummary({
  summary,
  sportCode,
  period,
  entries,
}: {
  summary: Summary;
  sportCode: string;
  period: HistoryPeriod;
  entries: readonly ProgressEntry[];
}) {
  return (
    <View className="gap-4 rounded-2xl border border-line bg-surface p-4">
      <View className="flex-row">
        <Figure label={summary.count > 1 ? 'Matchs' : 'Match'}>
          <CountUp value={summary.count} className="font-display text-4xl leading-10 text-ink" />
        </Figure>
        <View className="w-px bg-line" />
        <Figure label="Moyenne">
          <Text className="font-display text-4xl leading-10 text-ink">
            {formatRating(summary.average)}
          </Text>
        </Figure>
        <View className="w-px bg-line" />
        <Figure label="Meilleure">
          <Text className="font-display text-4xl leading-10 text-brand">
            {formatRating(summary.best)}
          </Text>
        </Figure>
      </View>
      <View className="gap-3 border-t border-line pt-3">
        <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
          Match après match
        </Text>
        <ProgressView sportCode={sportCode} period={period} entries={entries} />
      </View>
    </View>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="min-w-0 flex-1 items-center">
      {children}
      <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
        {label}
      </Text>
    </View>
  );
}
