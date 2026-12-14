import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, zoomFrom } from '@/shared/ui';

import type { HistoryRow, ResultTone } from '../model/cardHistory';

const TONES: Record<ResultTone, { box: string; text: string }> = {
  win: { box: 'bg-success-soft', text: 'text-success' },
  draw: { box: 'bg-raised', text: 'text-ink-muted' },
  loss: { box: 'bg-danger-soft', text: 'text-danger' },
};

/**
 * One match of the card history (US-18): the date and the opponent, the score and how it ended,
 * and the overall rating of that match in a yellow block, like the card's. A locked match
 * (RG-04) shows a star instead: tapping it goes to rate.
 */
export function HistoryRowItem({ row, onPress }: { row: HistoryRow; onPress: () => void }) {
  const { colors } = useTheme();
  const tone = row.result ? TONES[row.result.tone] : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.spoken}
      accessibilityHint={row.locked ? 'Ouvre la page Noter' : 'Ouvre la carte de ce match'}
      onPress={(event) => {
        zoomFrom(event);
        onPress();
      }}
      className="flex-row items-center gap-4 rounded-2xl border border-line bg-surface p-3 pl-4 active:border-brand active:bg-raised"
    >
      <View className="flex-1 gap-1">
        <Text className="font-display-bold text-xl uppercase text-ink">{row.date}</Text>
        {/* "contre" and the team's name, never cut (#289). */}
        <Text className="font-body text-sm text-ink-muted">{row.opponent}</Text>
        <View className="flex-row items-center gap-2">
          {row.score ? (
            <Text className="font-display-bold text-base text-ink">{row.score}</Text>
          ) : null}
          {row.result && tone ? (
            <View className={`rounded-full px-2 py-0.5 ${tone.box}`}>
              <Text className={`font-body-semibold text-xs ${tone.text}`}>{row.result.label}</Text>
            </View>
          ) : null}
        </View>
      </View>
      {row.locked ? (
        <View className="h-16 w-16 items-center justify-center gap-0.5 rounded-xl border-2 border-brand bg-brand-soft">
          <Icon name="star" color={colors['brand-dark']} size={20} />
          <Text className="font-body-semibold text-[11px] text-brand-dark">Noter</Text>
        </View>
      ) : (
        <View className="h-16 w-16 items-center justify-center rounded-xl bg-highlight">
          <Text className="font-display text-3xl text-on-highlight">{row.rating}</Text>
        </View>
      )}
      <Icon name="chevron-right" color={colors['ink-muted']} size={18} />
    </Pressable>
  );
}
