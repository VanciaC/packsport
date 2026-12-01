import { Pressable } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';

/**
 * A round arrow back to the page before (#45), placed before the title of a sub page: a match,
 * a new match, a match to rate.
 */
export function BackButton({ onPress, label = 'Retour' }: { onPress: () => void; label?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      className="h-11 w-11 items-center justify-center rounded-full border-2 border-line active:border-brand active:bg-raised"
      // The chevron points right: mirrored, it points back.
      style={{ transform: [{ scaleX: -1 }] }}
    >
      <Icon name="chevron-right" size={22} color={colors.ink} />
    </Pressable>
  );
}
