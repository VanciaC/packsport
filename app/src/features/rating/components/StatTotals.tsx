import { Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { agree } from '@/shared/grammar';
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
export function StatTotals({ card, tone }: { card: PlayerCard; tone: 'surface' | 'highlight' }) {
  const { colors } = useTheme();
  const onYellow = tone === 'highlight';
  const number = onYellow ? 'text-on-highlight' : 'text-ink';
  const label = onYellow ? 'text-on-highlight' : 'text-ink-muted';
  const items: { key: string; icon: IconName; total: number; label: string }[] = statTotals(
    card.stats,
  ).flatMap((item) =>
    item.icon ? [{ key: item.code, icon: item.icon, total: item.total, label: item.label }] : [],
  );
  // US-25: the man-of-the-match titles, unless the player hides them (null).
  if (card.manOfTheMatch != null) {
    items.push({
      key: 'MOTM',
      icon: 'trophy',
      total: card.manOfTheMatch,
      // #183: the sex is never shown on the card, it only makes this word agree.
      label: agree(card.sex, 'Homme du match', 'Femme du match'),
    });
  }

  // Equal columns: the same room for each icon and number, whatever their width (#45).
  return (
    <View className="flex-row gap-2">
      {items.map((item) => (
        <View
          key={item.key}
          accessible
          accessibilityLabel={`${item.total} ${item.label}`}
          className="min-w-0 flex-1 flex-row items-center gap-2"
        >
          <View
            className={`h-10 w-10 items-center justify-center rounded-lg ${onYellow ? 'bg-on-highlight' : 'bg-brand'}`}
            style={{ transform: [{ skewX: '-10deg' }, { rotate: '-4deg' }] }}
          >
            <View style={{ transform: [{ rotate: '4deg' }, { skewX: '10deg' }] }}>
              <Icon
                name={item.icon}
                size={24}
                strokeWidth={2.2}
                color={onYellow ? colors.highlight : colors['on-brand']}
              />
            </View>
          </View>
          <View className="min-w-0 flex-1">
            <CountUp value={item.total} className={`font-display text-4xl leading-10 ${number}`} />
            <Text
              numberOfLines={1}
              className={`font-body-bold text-[10px] uppercase tracking-wider ${label}`}
            >
              {item.label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
