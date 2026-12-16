import Svg, { G, Path } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { STARTER_CREST, starterIcon } from '@/shared/theme/cardArt';

/**
 * The crest of a title open to everyone (#325): the one the card paints, in plain slate. It has no
 * metal, so it never looks like a badge to unlock.
 */
export function StarterEmblem({ code, size }: { code: string; size: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size * 1.15} viewBox="-2 -2 104 118" accessible={false}>
      <Path d={STARTER_CREST} fill={colors['ink-muted']} />
      <G transform="translate(50 56) scale(0.86) translate(-50 -56)">
        <Path d={STARTER_CREST} fill={colors.raised} />
      </G>
      <G transform="translate(50 54) scale(1.9) translate(-12 -12)">
        <Path
          d={starterIcon(code)}
          fill="none"
          stroke={colors.ink}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}
