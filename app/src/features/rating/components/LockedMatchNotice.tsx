import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Icon } from '@/shared/ui';
import { useTheme } from '@/shared/theme';

import { lockedMatchText, type LockedMatch } from '../model/cardLock';

/**
 * RG-04 (#43): the latest match is left out of the card until the player rates in it. Says
 * so above the card, with a way to "Noter", so the missing match is never a mystery.
 */
export function LockedMatchNotice({ lock }: { lock: LockedMatch }) {
  const { colors } = useTheme();
  const { title, detail } = lockedMatchText(lock);
  return (
    <View
      accessibilityRole="summary"
      className="flex-row items-center gap-3 rounded-2xl border border-brand bg-brand-soft px-4 py-3"
    >
      <Icon name="star" color={colors['brand-dark']} />
      <View className="flex-1 gap-0.5">
        <Text className="font-body-semibold text-sm text-brand-dark">{title}</Text>
        <Text className="font-body text-sm text-ink">{detail}</Text>
      </View>
      <Button label="Noter" size="sm" onPress={() => router.push('/rate')} />
    </View>
  );
}
