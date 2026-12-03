import { router, type Href } from 'expo-router';
import { Pressable } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';

/**
 * A round arrow back to the page before (#45, #224), placed before the title of a sub page: a
 * match, a new match, a challenge, a match card. It goes back to wherever the player came from;
 * when there is nothing to go back to (the page was opened by a link or reloaded), it opens
 * `fallback`, the page this one belongs under.
 */
export function BackButton({
  fallback = '/',
  onPress,
  label = 'Retour',
}: {
  fallback?: Href;
  /** Replaces going back, for a step inside the same screen. */
  onPress?: () => void;
  label?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress ?? (() => goBack(fallback))}
      hitSlop={8}
      className="h-11 w-11 items-center justify-center rounded-full border-2 border-line active:border-brand active:bg-raised"
      // The chevron points right: mirrored, it points back.
      style={{ transform: [{ scaleX: -1 }] }}
    >
      <Icon name="chevron-right" size={22} color={colors.ink} />
    </Pressable>
  );
}

/** The page before, or `fallback` when this page is the first one of the visit. */
export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
