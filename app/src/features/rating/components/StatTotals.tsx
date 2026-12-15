import { Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme } from '@/shared/theme';
import { CountUp, Icon, type IconName } from '@/shared/ui';

import { statTotals } from '../model/cardDisplay';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * Goals and assists on the card (US-33, #54), with the matches counters at its bottom, over the
 * period chosen for the card: no frame, but loud, like the numbers of a sticker album. Each one
 * with its icon in a slanted badge (a ball for goals, a boot for assists), the number big and
 * counting up when it appears or the period changes, the name in capitals. `highlight` on the
 * yellow desktop card, `surface` on the phone's panel.
 */
export function StatTotals({
  card,
  tone,
  withMatches = false,
}: {
  card: PlayerCard;
  tone: 'surface' | 'highlight';
  /** The matches played first, a calendar: the season line under the "Mon Pack" card (#281). */
  withMatches?: boolean;
}) {
  const { colors } = useTheme();
  const onYellow = tone === 'highlight';
  const number = onYellow ? 'text-on-highlight' : 'text-ink';
  const label = onYellow ? 'text-on-highlight' : 'text-ink-muted';
  const items: { key: string; icon: IconName; total: number; label: string }[] = statTotals(
    card.stats,
  ).flatMap((item) =>
    item.icon ? [{ key: item.code, icon: item.icon, total: item.total, label: item.label }] : [],
  );
  if (withMatches) {
    const played = card.matchesPlayed ?? 0;
    items.unshift({
      key: 'MATCHES',
      icon: 'calendar',
      total: played,
      label: played > 1 ? 'Matchs' : 'Match',
    });
  }
  // US-25: the man-of-the-match titles, unless the player hides them (null).
  if (card.manOfTheMatch != null) {
    items.push({
      key: 'MOTM',
      icon: 'trophy',
      total: card.manOfTheMatch,
      // The same word for everyone (#254), whatever the sex.
      label: 'MVP',
    });
  }

  const labelClass = `font-body-bold text-[10px] uppercase leading-3 tracking-wide ${label}`;
  // Equal columns: the same room for each icon and number, whatever their width (#45).
  return (
    <View className="flex-row gap-2">
      {items.map((item) => (
        <View
          key={item.key}
          accessible
          accessibilityLabel={`${item.total} ${item.label}`}
          // Centred in its column, so the row is centred on the page whatever the numbers.
          className={`min-w-0 flex-1 gap-1 ${withMatches ? 'items-center' : ''}`}
        >
          <View className="flex-row items-center gap-1.5">
            {/* 36 px, not 40: on a phone, a third of the card leaves the name its room ("PASSES"). */}
            <View
              className={`h-9 w-9 items-center justify-center rounded-lg ${onYellow ? 'bg-on-highlight' : 'bg-brand'}`}
              style={{ transform: [{ skewX: '-10deg' }, { rotate: '-4deg' }] }}
            >
              <View style={{ transform: [{ rotate: '4deg' }, { skewX: '10deg' }] }}>
                <Icon
                  name={item.icon}
                  size={22}
                  strokeWidth={2.2}
                  color={onYellow ? colors.highlight : colors['on-brand']}
                />
              </View>
            </View>
            <View className={withMatches ? '' : 'min-w-0 flex-1'}>
              <CountUp
                value={item.total}
                className={`font-display text-4xl leading-10 ${number}`}
              />
              {/* Two lines when a third of a phone is not enough ("Passes / déc."). */}
              {withMatches ? null : (
                <Text numberOfLines={2} className={labelClass}>
                  {item.label}
                </Text>
              )}
            </View>
          </View>
          {/* Four columns on a phone: under the icon too, the name has the whole column. */}
          {withMatches ? (
            <Text numberOfLines={2} className={`text-center ${labelClass}`}>
              {item.label}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
