import { ActivityIndicator, Pressable, Text } from 'react-native';

import { useTheme } from '@/shared/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
};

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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      className={`min-h-12 items-center justify-center rounded-lg px-4 ${
        primary
          ? 'bg-brand active:bg-brand-dark'
          : 'border border-line bg-surface active:bg-brand-soft'
      } ${inactive ? 'opacity-60' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors['on-brand'] : colors.brand} />
      ) : (
        <Text className={`text-base font-semibold ${primary ? 'text-on-brand' : 'text-brand'}`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
