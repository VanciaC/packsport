import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { CountUp } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import type { HistorySummary as Summary } from '../model/cardHistory';

const CHART_HEIGHT = 72;
/** Room around the line so the dots are not cut. */
const PAD = 8;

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

/**
 * The ratings oldest to latest as a line. The scale fits the ratings (with half a point around),
 * so a change of 0.3 shows; the dashed line is the average.
 */
function Trend({ ratings }: { ratings: number[] }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const low = Math.min(...ratings) - 0.5;
  const high = Math.max(...ratings) + 0.5;
  const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  const x = (index: number) => PAD + (index * (width - 2 * PAD)) / (ratings.length - 1);
  const y = (rating: number) => PAD + ((high - rating) * (CHART_HEIGHT - 2 * PAD)) / (high - low);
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
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={CHART_HEIGHT}>
            <Line
              x1={PAD}
              x2={width - PAD}
              y1={y(average)}
              y2={y(average)}
              stroke={colors.line}
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
            <Polyline
              points={ratings.map((rating, index) => `${x(index)},${y(rating)}`).join(' ')}
              fill="none"
              stroke={colors['ink-muted']}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {ratings.map((rating, index) => (
              <Circle
                key={index}
                cx={x(index)}
                cy={y(rating)}
                r={index === last ? 6 : 3.5}
                fill={index === last ? colors.highlight : colors.surface}
                stroke={index === last ? colors.highlight : colors['ink-muted']}
                strokeWidth={2}
              />
            ))}
          </Svg>
        ) : (
          <View style={{ height: CHART_HEIGHT }} />
        )}
      </View>
    </View>
  );
}
