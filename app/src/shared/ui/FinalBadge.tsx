import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';

/**
 * "Score définitif" (#45): a validated match, whose score and stats can no longer change. The
 * same pill as the countdown badge, in white on a raised background: visible, and not read as
 * a result (green or red) beside "Victoire".
 */
export function FinalBadge() {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="Score définitif : il ne peut plus changer"
      className="flex-row items-center gap-1.5 self-start rounded-full border-2 border-ink bg-raised px-3 py-1"
    >
      <Icon name="check" size={14} strokeWidth={3} color={colors.ink} />
      <Text className="font-display-bold text-sm uppercase tracking-wider text-ink">
        Score définitif
      </Text>
    </View>
  );
}
