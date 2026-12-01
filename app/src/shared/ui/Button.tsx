import { ActivityIndicator, Animated, Pressable, Text } from 'react-native';

import { useTheme } from '@/shared/theme';

import { usePressScale } from './usePressScale';

type Props = {
  label: string;
  onPress: () => void;
  /** primary: the one action of the screen, filled. secondary: outlined, for the others. */
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
};

/**
 * A pill-shaped button, at least 48 px high so it is easy to hit with a thumb. It squeezes a
 * little while pressed (#138).
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: Props) {
  const { colors } = useTheme();
  const primary = variant === 'primary';
  const inactive = disabled || loading;
  const press = usePressScale();
  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="button"
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={onPress}
        className={`min-h-12 items-center justify-center rounded-full px-6 ${
          primary
            ? 'bg-brand active:bg-brand-dark'
            : 'border-2 border-brand bg-transparent active:bg-brand-soft'
        } ${inactive ? 'opacity-60' : ''}`}
      >
        {loading ? (
          <ActivityIndicator color={primary ? colors['on-brand'] : colors.brand} />
        ) : (
          <Text className={`font-body-bold text-base ${primary ? 'text-on-brand' : 'text-brand'}`}>
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}
