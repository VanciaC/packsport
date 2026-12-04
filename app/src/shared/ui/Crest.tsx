import { Image, View } from 'react-native';

import { teamColor, useTheme } from '@/shared/theme';

import { Icon } from './Icon';

/**
 * A team's crest (#45, #175): the logo the team uploaded, or a shield until it has one. Square
 * with rounded corners, so most logos fit without being cut. With the team's colour (US-07), the
 * shield sits on it and the logo gets a border of it; without, both stay neutral.
 */
export function Crest({
  name,
  uri,
  color,
  size = 44,
}: {
  /** The team's name, read by screen readers. */
  name: string;
  uri?: string | null;
  /** The team's colour code ("BLUE"...), or none. */
  color?: string | null;
  size?: number;
}) {
  const { colors } = useTheme();
  const swatch = teamColor(color);
  const border = Math.max(2, Math.round(size * 0.04));
  return (
    <View
      accessibilityLabel={`Blason de ${name}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.26),
        borderWidth: border,
        // Black or white on a page of the same tone: the line keeps the edge visible.
        borderColor: swatch && uri ? swatch.fill : colors.line,
        backgroundColor: swatch && !uri ? swatch.fill : colors.raised,
      }}
      className="items-center justify-center overflow-hidden"
    >
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          style={{ width: size - border * 2, height: size - border * 2 }}
        />
      ) : (
        <Icon
          name="shield"
          size={Math.round(size * 0.55)}
          color={swatch ? swatch.on : colors['ink-muted']}
        />
      )}
    </View>
  );
}
