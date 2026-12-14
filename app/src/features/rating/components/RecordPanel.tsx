import { Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme } from '@/shared/theme';
import { CountUp, Icon, Panel } from '@/shared/ui';

import { recordSummary } from '../model/record';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * "Bilan" (US-33, #54), over the card's period: the win rate big, a slanted bar split into
 * wins, draws and losses with their counts, and goals and assists per match.
 */
export function RecordPanel({
  card,
  bare = false,
}: {
  card: PlayerCard;
  /** Without its panel and title: inside the "Bilan" fold of "Mon Pack" (#281). */
  bare?: boolean;
}) {
  const { colors } = useTheme();
  const summary = recordSummary(card);
  const parts = [
    {
      key: 'W',
      count: summary.wins,
      label: 'Victoires',
      bar: 'bg-fair-play',
      text: 'text-fair-play',
    },
    { key: 'D', count: summary.draws, label: 'Nuls', bar: 'bg-ink-muted', text: 'text-ink-muted' },
    { key: 'L', count: summary.losses, label: 'Défaites', bar: 'bg-danger', text: 'text-danger' },
  ];

  const content = (
    <>
      <View className="flex-row items-end gap-4">
        <View>
          {summary.winRate === null ? (
            <Text className="font-display text-5xl leading-[52px] text-ink-muted">–</Text>
          ) : (
            <View className="flex-row items-baseline">
              <CountUp
                value={summary.winRate}
                className="font-display text-5xl leading-[52px] text-ink"
              />
              <Text className="font-display text-2xl text-ink"> %</Text>
            </View>
          )}
          <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
            De victoires
          </Text>
        </View>
        <View className="min-w-0 flex-1 gap-2">
          {/* One slanted bar, split like the results: wins, draws, losses. */}
          <View
            className="h-3 flex-row overflow-hidden rounded-sm bg-line"
            style={{ transform: [{ skewX: '-12deg' }] }}
          >
            {summary.decided > 0
              ? parts.map((part) =>
                  part.count > 0 ? (
                    <View key={part.key} className={part.bar} style={{ flex: part.count }} />
                  ) : null,
                )
              : null}
          </View>
          <View className="flex-row flex-wrap gap-x-3">
            {parts.map((part) => (
              <Text key={part.key} className="font-body-semibold text-xs text-ink-muted">
                <Text className={`font-display-bold text-base ${part.text}`}>{part.count}</Text>{' '}
                {part.label}
              </Text>
            ))}
          </View>
        </View>
      </View>
      <View className="flex-row gap-4">
        {[
          { icon: 'ball' as const, value: summary.goalsPerMatch, label: 'Buts / match' },
          { icon: 'boot' as const, value: summary.assistsPerMatch, label: 'P. déc. / match' },
        ].map((item) => (
          <View key={item.label} className="min-w-0 flex-1 flex-row items-center gap-2">
            <Icon name={item.icon} size={20} color={colors.brand} />
            <Text className="font-display text-2xl text-ink">
              {item.value === null ? '–' : item.value.toFixed(1)}
            </Text>
            {/* #289: short enough to read whole on a phone, and it wraps rather than being cut. */}
            <Text className="min-w-0 flex-1 font-body text-xs leading-4 text-ink-muted">
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
  return bare ? (
    <View className="gap-4">{content}</View>
  ) : (
    <Panel dense title="Bilan">
      {content}
    </Panel>
  );
}
