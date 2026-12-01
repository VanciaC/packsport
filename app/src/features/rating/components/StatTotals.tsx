import { Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme } from '@/shared/theme';
import { CountUp, Icon } from '@/shared/ui';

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
  const items = statTotals(card.stats);
  const number = onYellow ? 'text-on-highlight' : 'text-ink';
  const label = onYellow ? 'text-on-highlight' : 'text-ink-muted';
  const played = card.matchesPlayed ?? 0;

  return (
    <View className="flex-row flex-wrap items-end gap-4">
      {items.map((item) => (
        <View
          key={item.code}
          accessible
          accessibilityLabel={`${item.total} ${item.label}`}
          className="flex-row items-center gap-2.5"
        >
          {item.icon ? (
            <View
              className={`h-11 w-11 items-center justify-center rounded-lg ${onYellow ? 'bg-on-highlight' : 'bg-brand'}`}
              style={{ transform: [{ skewX: '-10deg' }, { rotate: '-4deg' }] }}
            >
              <View style={{ transform: [{ rotate: '4deg' }, { skewX: '10deg' }] }}>
                <Icon
                  name={item.icon}
                  size={26}
                  strokeWidth={2.2}
                  color={onYellow ? colors.highlight : colors['on-brand']}
                />
              </View>
            </View>
          ) : null}
          <View>
            <CountUp
              value={item.total}
              className={`font-display text-5xl leading-[48px] ${number}`}
            />
            <Text className={`font-body-bold text-[11px] uppercase tracking-widest ${label}`}>
              {item.label}
            </Text>
          </View>
        </View>
      ))}
      {/* US-25: the man-of-the-match titles, unless the player hides them (null). */}
      {card.manOfTheMatch != null ? (
        <View
          accessible
          accessibilityLabel={`${card.manOfTheMatch} fois homme du match`}
          className="flex-row items-center gap-2.5"
        >
          <View
            className={`h-11 w-11 items-center justify-center rounded-lg ${onYellow ? 'bg-on-highlight' : 'bg-brand'}`}
            style={{ transform: [{ skewX: '-10deg' }, { rotate: '-4deg' }] }}
          >
            <View style={{ transform: [{ rotate: '4deg' }, { skewX: '10deg' }] }}>
              <Icon
                name="trophy"
                size={26}
                strokeWidth={2.2}
                color={onYellow ? colors.highlight : colors['on-brand']}
              />
            </View>
          </View>
          <View>
            <CountUp
              value={card.manOfTheMatch}
              className={`font-display text-5xl leading-[48px] ${number}`}
            />
            <Text className={`font-body-bold text-[11px] uppercase tracking-widest ${label}`}>
              Homme du match
            </Text>
          </View>
        </View>
      ) : null}
      <View accessible accessibilityLabel={`${played} matchs joués`} className="ml-auto items-end">
        <CountUp value={played} className={`font-display text-3xl leading-8 ${number}`} />
        <Text className={`font-body-bold text-[11px] uppercase tracking-widest ${label}`}>
          {played > 1 ? 'Matchs joués' : 'Match joué'}
        </Text>
      </View>
    </View>
  );
}
