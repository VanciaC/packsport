import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { CountUp } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import type { HistorySummary as Summary } from '../model/cardHistory';
import { TrendLine } from './TrendLine';

/**
 * The top of the card history (US-18), a panel like the others: the matches of the period, the
 * average and best match rating side by side, then the rating match after match as a line, the
 * latest point in the card's yellow. The line needs two rated matches.
 */
export function HistorySummary({ summary }: { summary: Summary }) {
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
      {summary.ratings.length > 1 ? <Trend ratings={summary.ratings} /> : null}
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

/** The ratings oldest to latest, with whether the last match went up or down. */
function Trend({ ratings }: { ratings: number[] }) {
  const last = ratings.length - 1;
  const change = ratings[last]! - ratings[last - 1]!;
  return (
    <View
      accessible
      accessibilityLabel={`Tes notes match après match : ${ratings.map(formatRating).join(', ')}`}
      className="gap-1 border-t border-line pt-3"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
          Match après match
        </Text>
        <Text
          className={`font-body-semibold text-xs ${
            change > 0 ? 'text-success' : change < 0 ? 'text-danger' : 'text-ink-muted'
          }`}
        >
          {change > 0 ? '▲' : change < 0 ? '▼' : '='} dernier match
        </Text>
      </View>
      <TrendLine points={ratings} />
    </View>
  );
}
