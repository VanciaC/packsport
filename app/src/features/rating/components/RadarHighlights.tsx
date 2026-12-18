import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import { signed } from '../model/cardPeriod';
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
}: {
  lines: readonly RadarLine[];
  selected: number;
  onSelect: (index: number) => void;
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
          <View className="gap-1.5">
            <Text className="font-body-semibold text-xs uppercase tracking-wide text-ink-muted">
              {row.title}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {row.items.map(({ index, line }) => (
                <Chip
                  key={line.code}
                  tone={row.tone}
                  line={line}
                  active={index === selected}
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
  strength: { box: 'border-brand bg-brand-soft', text: 'text-ink', icon: 'star' },
  up: { box: 'border-success bg-success-soft', text: 'text-success', icon: 'trend-up' },
  down: { box: 'border-danger bg-danger-soft', text: 'text-danger', icon: 'trend-up' },
} as const;

function Chip({
  tone,
  line,
  active,
  onPress,
}: {
  tone: Tone;
  line: RadarLine;
  active: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const look = TONES[tone];
  const figure =
    tone === 'strength'
      ? formatRating(line.value)
      : line.change !== null
        ? signed(line.change)
        : '';
  const iconColour =
    tone === 'strength' ? colors.ink : tone === 'up' ? colors.success : colors.danger;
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
