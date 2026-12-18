import { Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme, type ColorToken } from '@/shared/theme';
import { Icon } from '@/shared/ui';

import { coachComment } from '../model/coachComment';
import type { RadarLine } from '../model/myCard';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * #361: "Le mot du coach" under the radar: what a football coach would say of this profile, from
 * its strongest and weakest categories. Nothing before the ratings.
 */
export function CoachComment({
  card,
  lines,
  accent = 'brand',
}: {
  card: PlayerCard;
  lines: readonly RadarLine[];
  /** The card's accent (#367). */
  accent?: ColorToken;
}) {
  const { colors } = useTheme();
  const text = coachComment(lines, { id: card.playerId, name: card.displayName, sex: card.sex });
  if (!text) return null;
  return (
    <View className="flex-row gap-3 rounded-2xl border border-line bg-raised px-4 py-3">
      <Icon name="spark" size={20} color={colors[accent]} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text
          className="font-display-bold text-sm uppercase tracking-widest"
          style={{ color: colors[accent] }}
        >
          Le mot du coach
        </Text>
        <Text className="font-body text-sm italic leading-5 text-ink">« {text} »</Text>
      </View>
    </View>
  );
}
