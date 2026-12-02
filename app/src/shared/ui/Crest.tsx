import { Image, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';

/**
 * A team's crest (#45): the logo the team uploaded, or an empty shield until it has one. Square
 * with rounded corners, so most logos fit without being cut.
 */
export function Crest({
  name,
  uri,
  size = 44,
}: {
  /** The team's name, read by screen readers. */
  name: string;
  uri?: string | null;
  size?: number;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel={`Blason de ${name}`}
      style={{ width: size, height: size }}
      className="items-center justify-center overflow-hidden rounded-xl border-2 border-line bg-raised"
    >
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          style={{ width: size - 4, height: size - 4 }}
        />
      ) : (
        <Icon name="shield" size={Math.round(size * 0.55)} color={colors['ink-muted']} />
      )}
    </View>
  );
}
