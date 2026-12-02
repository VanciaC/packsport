import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { CountUp } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import type { HistorySummary as Summary } from '../model/cardHistory';

/**
 * The top of the card history (US-18), on the card's yellow: the matches of the period, the
 * average and best match rating, counting up like the card's numbers, and one bar per rated
 * match, oldest to latest, the latest one solid: the season at a glance.
 */
export function HistorySummary({ summary }: { summary: Summary }) {
  const bars = summary.ratings.slice(-16);
  return (
    <View className="gap-4 rounded-[28px] bg-highlight p-5">
      <View className="flex-row gap-2">
        <Figure label={summary.count > 1 ? 'Matchs' : 'Match'}>
          <CountUp
            value={summary.count}
            className="font-display text-5xl leading-[52px] text-on-highlight"
          />
        </Figure>
        <Figure label="Moyenne">
          <Text className="font-display text-5xl leading-[52px] text-on-highlight">
            {formatRating(summary.average)}
          </Text>
        </Figure>
        <Figure label="Meilleure">
          <Text className="font-display text-5xl leading-[52px] text-on-highlight">
            {formatRating(summary.best)}
          </Text>
        </Figure>
      </View>
      {bars.length > 1 ? (
        <View
          accessible
          accessibilityLabel={`Notes match après match : ${bars.map(formatRating).join(', ')}`}
          className="h-14 flex-row items-end gap-1"
        >
          {bars.map((rating, index) => (
            <View
              key={index}
              className="flex-1 rounded-t-md bg-on-highlight"
              style={{
                // Out of 10, with a floor so a low rating still shows.
                height: `${Math.max(8, rating * 10)}%`,
                opacity: index === bars.length - 1 ? 1 : 0.3,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="min-w-0 flex-1">
      {children}
      <Text className="font-body-bold text-[10px] uppercase tracking-wider text-on-highlight">
        {label}
      </Text>
    </View>
  );
}
