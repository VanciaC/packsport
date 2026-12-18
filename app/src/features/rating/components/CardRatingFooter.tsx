import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon } from '@/shared/ui';

import { HIDDEN_VALUE } from '../model/cardDisplay';
import { changeText } from '../model/cardHistory';

/**
 * The footer of a match card in the history (US-18): that match's card rating in a small yellow
 * block, like the card's, with its change against the match before; or, for a locked match
 * (RG-04), that its ratings wait for the player to rate; or, for a match without its rating yet
 * (#343), what it waits for. Laid out like the footer of "Noter".
 */
export function CardRatingFooter({
  rating,
  change,
  locked,
  waiting = null,
}: {
  /** "7.4", or the card's dash while hidden. */
  rating: string;
  change: number | null;
  locked: boolean;
  /** #343: "1 votant sur 3", "Pas encore de note"; null once the rating shows. */
  waiting?: string | null;
}) {
  const { colors } = useTheme();
  if (locked) {
    return (
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-12 items-center justify-center rounded-lg bg-brand">
          <Icon name="star" color={colors['on-brand']} size={20} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-display-bold text-base uppercase text-brand">
            Tes notes t’attendent
          </Text>
          <Text numberOfLines={1} className="font-body text-sm text-ink-muted">
            Note tes coéquipiers pour les voir
          </Text>
        </View>
        <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
      </View>
    );
  }
  if (waiting) {
    return (
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-12 items-center justify-center rounded-lg bg-raised">
          <Icon name="clock" color={colors['ink-muted']} size={20} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-display-bold text-base uppercase text-ink">
            Carte en attente de notes
          </Text>
          <Text numberOfLines={1} className="font-body-semibold text-sm text-ink-muted">
            {waiting}
          </Text>
        </View>
        <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
      </View>
    );
  }
  const text = changeText(change);
  const tone =
    change === null || change === 0
      ? 'text-ink-muted'
      : change > 0
        ? 'text-success'
        : 'text-danger';
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-10 w-12 items-center justify-center rounded-lg bg-highlight">
        <Text className="font-display text-2xl text-on-highlight">{rating}</Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-display-bold text-base uppercase text-ink">Ta carte de match</Text>
        <Text numberOfLines={1} className={`font-body-semibold text-sm ${tone}`}>
          {rating === HIDDEN_VALUE
            ? 'Pas encore assez de notes (3 minimum)'
            : (text ?? 'Note du match')}
        </Text>
      </View>
      <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
    </View>
  );
}
