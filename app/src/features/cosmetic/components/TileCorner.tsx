import { Heart, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Animated, Pressable } from 'react-native';

import { useTheme } from '@/shared/theme';
import { usePressScale } from '@/shared/ui';

/** The small round button on the left corner of an option (#320): like it, or remove it. */
function Corner({
  label,
  checked,
  onPress,
  children,
}: {
  label: string;
  checked?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const press = usePressScale(0.85);
  return (
    <Animated.View style={[press.style, { position: 'absolute', left: 4, top: 4 }]}>
      <Pressable
        {...press.handlers}
        accessibilityRole={checked === undefined ? 'button' : 'switch'}
        accessibilityLabel={label}
        accessibilityState={checked === undefined ? undefined : { checked }}
        hitSlop={6}
        onPress={onPress}
        className="h-8 w-8 items-center justify-center rounded-full border border-line bg-surface active:bg-raised"
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function LikeButton({
  name,
  liked,
  onChange,
}: {
  name: string;
  liked: boolean;
  onChange: (liked: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <Corner label={`J’aime : ${name}`} checked={liked} onPress={() => onChange(!liked)}>
      <Heart
        size={17}
        strokeWidth={2.25}
        color={liked ? colors.danger : colors['ink-muted']}
        fill={liked ? colors.danger : 'none'}
      />
    </Corner>
  );
}

export function RemoveButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Corner label="Retirer cette carte de mes favoris" onPress={onPress}>
      <X size={17} strokeWidth={2.5} color={colors['ink-muted']} />
    </Corner>
  );
}
