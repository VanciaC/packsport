import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon } from '@/shared/ui';

import { badgeIcon, type Badge } from '../model/badges';

/** The fill of an unlocked medal: its metal, or gold for a badge with one level. */
const FILL = {
  BRONZE: 'bg-bronze',
  SILVER: 'bg-silver',
  GOLD: 'bg-gold',
  PLATINUM: 'bg-platinum',
  DIAMOND: 'bg-diamond',
  // The best: a gold ring around it.
  LEGEND: 'bg-legend border-[3px] border-gold',
} as const;

/**
 * A badge's medal (#56): filled with its metal once unlocked, the icon of the badge on it; a
 * dashed outline while locked, a "?" for a secret one.
 */
export function BadgeMedal({ badge, size = 52 }: { badge: Badge; size?: number }) {
  const { colors } = useTheme();
  const unlocked = badge.level > 0;
  const hiddenSecret = badge.secret && !unlocked;
  const fill = unlocked
    ? FILL[badge.tier ?? 'GOLD']
    : 'bg-raised border-2 border-dashed border-line';
  return (
    <View
      accessible={false}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className={`items-center justify-center ${fill}`}
    >
      {hiddenSecret ? (
        <Text
          className="font-display text-ink-muted"
          style={{ fontSize: size * 0.45, lineHeight: size * 0.55 }}
        >
          ?
        </Text>
      ) : (
        <Icon
          name={badgeIcon(badge)}
          size={size * 0.46}
          strokeWidth={unlocked ? 2.4 : 2}
          color={unlocked ? colors['on-highlight'] : colors['ink-muted']}
        />
      )}
    </View>
  );
}
