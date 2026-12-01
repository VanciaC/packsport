import { Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme } from '@/shared/theme';
import { Icon } from '@/shared/ui';

import { statTotals } from '../model/cardDisplay';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * Goals and assists on the card (US-33, #54), over the period chosen for the card (all,
 * season, 30 days, last match), with the matches played: each one with its icon in a slanted
 * badge, the number big. Matches played count whether rated or not. `highlight` on the yellow
 * desktop card, `surface` on the phone's panel.
 */
export function StatTotals({ card, tone }: { card: PlayerCard; tone: 'surface' | 'highlight' }) {
  const { colors } = useTheme();
  const onYellow = tone === 'highlight';
  const items = statTotals(card.stats);
  const text = onYellow ? 'text-on-highlight' : 'text-ink';
  const muted = onYellow ? 'text-on-highlight' : 'text-ink-muted';

  return (
    <View className="flex-row gap-2">
      {items.map((item) => (
        <View
          key={item.code}
          accessible
          accessibilityLabel={`${item.total} ${item.label}`}
          className={`flex-1 flex-row items-center gap-2 rounded-xl px-2.5 py-2 ${
            onYellow ? 'border-2 border-on-highlight' : 'border border-line bg-canvas'
          }`}
        >
          {item.icon ? (
            <View
              className={`h-9 w-9 items-center justify-center rounded-md ${onYellow ? 'bg-on-highlight' : 'bg-brand'}`}
              style={{ transform: [{ skewX: '-8deg' }] }}
            >
              <View style={{ transform: [{ skewX: '8deg' }] }}>
                <Icon
                  name={item.icon}
                  size={20}
                  strokeWidth={2.2}
                  color={onYellow ? colors.highlight : colors['on-brand']}
                />
              </View>
            </View>
          ) : null}
          <View>
            <Text className={`font-display text-3xl leading-8 ${text}`}>{item.total}</Text>
            <Text numberOfLines={1} className={`font-body-semibold text-[11px] ${muted}`}>
              {item.label}
            </Text>
          </View>
        </View>
      ))}
      <View
        accessible
        accessibilityLabel={`${card.matchesPlayed ?? 0} matchs joués`}
        className={`flex-1 rounded-xl px-2.5 py-2 ${onYellow ? 'border-2 border-on-highlight' : 'border border-line bg-canvas'}`}
      >
        <Text className={`font-display text-3xl leading-8 ${text}`}>{card.matchesPlayed ?? 0}</Text>
        <Text numberOfLines={1} className={`font-body-semibold text-[11px] ${muted}`}>
          {(card.matchesPlayed ?? 0) > 1 ? 'Matchs joués' : 'Match joué'}
        </Text>
      </View>
    </View>
  );
}
