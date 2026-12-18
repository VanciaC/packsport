import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import { signed } from '../model/cardPeriod';
import { DEFAULT_SKIN, type CardAccent } from '../model/cardSkin';
import { radarHighlights, type Highlight } from '../model/radarHighlights';
import type { RadarLine } from '../model/myCard';

type Tone = 'strength' | 'up' | 'down';

/**
 * #360: under the chart, what stands out: the strengths, what rose and what fell over the period.
 * Each chip selects its branch on the chart. Comes in one row after the other; nothing before
 * three raters.
 */
export function RadarHighlights({
  lines,
  selected,
  onSelect,
  accent = DEFAULT_SKIN.accent,
}: {
  lines: readonly RadarLine[];
  selected: number;
  onSelect: (index: number) => void;
  /** The card's accent (#367): the strengths are in its colours. */
  accent?: CardAccent;
}) {
  const { strengths, rising, falling } = radarHighlights(lines);
  const rows: { tone: Tone; title: string; items: Highlight[] }[] = [
    { tone: 'strength' as const, title: 'Points forts', items: strengths },
    { tone: 'up' as const, title: 'En progrès', items: rising },
    { tone: 'down' as const, title: 'En baisse', items: falling },
  ].filter((row) => row.items.length > 0);
  if (rows.length === 0) return null;

  return (
    <View className="gap-3">
      {rows.map((row, order) => (
        <Appear key={row.tone} order={order}>
          {/* #367: the title on the left of its chips: one line a row when it fits. */}
          <View className="flex-row items-center gap-2">
            <Text className="w-24 font-display-bold text-sm uppercase tracking-wide text-ink-muted">
              {row.title}
            </Text>
            <View className="min-w-0 flex-1 flex-row flex-wrap gap-2">
              {row.items.map(({ index, line }) => (
                <Chip
                  key={line.code}
                  tone={row.tone}
                  line={line}
                  active={index === selected}
                  accent={accent}
                  onPress={() => onSelect(index)}
                />
              ))}
            </View>
          </View>
        </Appear>
      ))}
    </View>
  );
}

const TONES = {
  up: { box: 'border-success bg-success-soft', text: 'text-success', icon: 'trend-up' },
  down: { box: 'border-danger bg-danger-soft', text: 'text-danger', icon: 'trend-up' },
} as const;

function Chip({
  tone,
  line,
  active,
  accent,
  onPress,
}: {
  tone: Tone;
  line: RadarLine;
  active: boolean;
  accent: CardAccent;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  if (tone === 'strength') {
    // #367: a slanted chip in the card's colours, like the app's tabs: the name, then the value
    // set in a darker notch, like the rating on the card.
    const ink = colors[accent.onBlock];
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${line.name}, point fort, ${formatRating(line.value)}`}
        aria-pressed={active}
        onPress={onPress}
        className="min-h-9 flex-row items-center gap-2 rounded-md py-1 pl-3 pr-1"
        style={{
          backgroundColor: colors[accent.block],
          transform: [{ skewX: '-8deg' }],
          boxShadow: active
            ? `0 0 0 2px ${colors.canvas}, 0 0 0 4px ${colors[accent.text]}`
            : undefined,
        }}
      >
        <Text className="font-display-bold text-sm tracking-widest" style={{ color: ink }}>
          {line.short}
        </Text>
        <View className="rounded px-1.5" style={{ backgroundColor: colors.canvas }}>
          <Text className="font-display text-lg leading-6" style={{ color: colors[accent.text] }}>
            {formatRating(line.value)}
          </Text>
        </View>
      </Pressable>
    );
  }
  const look = TONES[tone];
  const figure = line.change !== null ? signed(line.change) : '';
  const iconColour = tone === 'up' ? colors.success : colors.danger;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${line.name}, ${figure}`}
      aria-pressed={active}
      onPress={onPress}
      className={`min-h-9 flex-row items-center gap-1.5 rounded-full border px-3 ${look.box} ${
        active ? 'border-2' : ''
      }`}
    >
      {/* A fall is the rise's arrow upside down. */}
      <View style={tone === 'down' ? { transform: [{ scaleY: -1 }] } : undefined}>
        <Icon name={look.icon} size={14} color={iconColour} />
      </View>
      <Text className={`font-body-semibold text-xs ${look.text}`}>
        {line.short} <Text className="font-body-bold">{figure}</Text>
      </Text>
    </Pressable>
  );
}

/** Slides up and fades in, a beat after the row above. At once with reduced motion. */
function Appear({ order, children }: { order: number; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [shown] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) return;
    const motion = Animated.timing(shown, {
      toValue: 1,
      duration: 320,
      delay: 120 * order,
      useNativeDriver: NATIVE_DRIVER,
    });
    motion.start();
    return () => motion.stop();
  }, [reduced, shown, order]);
  return (
    <Animated.View
      style={{
        opacity: shown,
        transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}
