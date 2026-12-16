import { Pressable, Text } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, useReducedMotion } from '@/shared/ui';

import { useCardsPaused } from '../model/cardMotion';

/** Stops the cards on my screen, or lets them move again (#326). Nothing with reduced motion. */
export function PauseButton() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [paused, setPaused] = useCardsPaused();
  if (reduced) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={paused ? 'Animer les cartes' : 'Mettre les cartes en pause'}
      onPress={() => setPaused(!paused)}
      className="h-11 flex-row items-center gap-2 rounded-full border border-line bg-surface px-4 hover:bg-raised active:bg-raised"
    >
      <Icon name={paused ? 'play' : 'pause'} size={18} strokeWidth={2.2} color={colors.ink} />
      <Text className="font-body-semibold text-sm text-ink">{paused ? 'Animer' : 'Pause'}</Text>
    </Pressable>
  );
}
