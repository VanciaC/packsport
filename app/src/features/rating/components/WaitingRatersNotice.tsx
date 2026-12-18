import { Text, View } from 'react-native';

import { Icon } from '@/shared/ui';
import { useTheme } from '@/shared/theme';

/**
 * #342: the match of "Dernier match" has ratings, but too few raters to show any (RG-09). Says
 * so above the card, like the lock (RG-04), so a card without numbers is never a mystery.
 */
export function WaitingRatersNotice({ text }: { text: { title: string; detail: string } }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="summary"
      className="flex-row items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-3"
    >
      <Icon name="clock" color={colors['ink-muted']} />
      <View className="flex-1 gap-0.5">
        <Text className="font-body-semibold text-sm text-ink">{text.title}</Text>
        <Text className="font-body text-sm text-ink-muted">{text.detail}</Text>
      </View>
    </View>
  );
}
