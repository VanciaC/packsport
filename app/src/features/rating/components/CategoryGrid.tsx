import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme } from '@/shared/theme';
import { NATIVE_DRIVER, usePressScale, useReducedMotion } from '@/shared/ui';

import { categoryLabel } from '../model/categoryLabel';
import { formatRating } from '../model/cardDisplay';

type Category = components['schemas']['CategoryResponse'];

/** Delay between two tiles coming in, in ms: a quick wave, over in a quarter of a second. */
const STAGGER_MS = 45;

/** Three tiles per row, as on a FUT card. */
const PER_ROW = 3;

/**
 * The radar categories on the card, one framed tile each in a 3 × 2 grid (#138, #140): short
 * name and value, "–" while a category has fewer than three raters (RG-09). Tapping a tile
 * selects the same branch on the radar chart, as tapping the branch does; the chosen tile is
 * filled. The categories come in the radar's order, so a tile's index is its branch's index.
 * The tiles come in one after the other each time the values change (a new period).
 */
export function CategoryGrid({
  categories,
  tone,
  selected,
  onSelect,
}: {
  categories: readonly Category[];
  /** `surface` on the phone's panel, `highlight` on the yellow desktop card. */
  tone: 'surface' | 'highlight';
  /** Index of the branch chosen on the radar, if any. */
  selected?: number;
  onSelect?: (index: number) => void;
}) {
  const reduced = useReducedMotion();
  // One value per tile, created once: the categories of a sport don't change on screen.
  const [entrances] = useState(() => categories.map(() => new Animated.Value(1)));
  const signature = categories.map((category) => `${category.code}:${category.value}`).join('|');

  useEffect(() => {
    if (reduced) return;
    entrances.forEach((entrance) => entrance.setValue(0));
    Animated.stagger(
      STAGGER_MS,
      entrances.map((entrance) =>
        Animated.spring(entrance, {
          toValue: 1,
          speed: 18,
          bounciness: 6,
          useNativeDriver: NATIVE_DRIVER,
        }),
      ),
    ).start();
  }, [signature, reduced, entrances]);

  const rows: number[][] = [];
  categories.forEach((_, index) => {
    if (index % PER_ROW === 0) rows.push([]);
    rows[rows.length - 1]?.push(index);
  });

  return (
    <View className="gap-2">
      {rows.map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((index) => {
            const category = categories[index];
            if (!category) return null;
            return (
              <Tile
                key={category.code ?? index}
                category={category}
                tone={tone}
                active={index === selected}
                entrance={entrances[index]}
                onPress={onSelect ? () => onSelect(index) : undefined}
              />
            );
          })}
          {/* Keep the last row's tiles the same width as the others. */}
          {Array.from({ length: PER_ROW - row.length }, (_, gap) => (
            <View key={`gap-${gap}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}

/** Colours of a tile, by card and by state: the chosen one is filled, as a pill would be. */
const TILE = {
  surface: {
    idle: { box: 'border-line bg-canvas', name: 'text-ink-muted', value: 'text-ink' },
    active: { box: 'border-brand bg-brand', name: 'text-on-brand', value: 'text-on-brand' },
  },
  highlight: {
    idle: {
      box: 'border-on-highlight bg-transparent',
      name: 'text-on-highlight',
      value: 'text-on-highlight',
    },
    active: {
      box: 'border-on-highlight bg-on-highlight',
      name: 'text-highlight',
      value: 'text-highlight',
    },
  },
} as const;

/** The theme colour of a tile's gauge, by card and by state. */
const GAUGE = {
  surface: { idle: 'brand', active: 'on-brand' },
  highlight: { idle: 'on-highlight', active: 'highlight' },
} as const;

function Tile({
  category,
  tone,
  active,
  entrance,
  onPress,
}: {
  category: Category;
  tone: 'surface' | 'highlight';
  active: boolean;
  entrance: Animated.Value | undefined;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const press = usePressScale(0.94);
  const label = categoryLabel(category.code, category.name);
  const colors = TILE[tone][active ? 'active' : 'idle'];
  const gauge = theme.colors[GAUGE[tone][active ? 'active' : 'idle']];
  const shown = category.shown ?? false;
  const ratio = shown && category.value != null ? Math.min(1, Math.max(0, category.value / 10)) : 0;

  // The gauge fills up to the value, like a power bar in a sports game (#148). Width is not
  // animated by the native driver, so this one runs on the JavaScript side: six tiles, cheap.
  const [fill] = useState(() => new Animated.Value(reduced ? ratio : 0));
  useEffect(() => {
    if (reduced) {
      fill.setValue(ratio);
      return;
    }
    fill.setValue(0);
    Animated.timing(fill, {
      toValue: ratio,
      duration: 700,
      delay: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [ratio, reduced, fill]);

  const enter = entrance
    ? {
        opacity: entrance,
        transform: [
          { translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
        ],
      }
    : undefined;

  return (
    // Two Animated views: the entrance moves the tile in, the press squeezes it.
    <Animated.View style={[{ flex: 1 }, enter]}>
      <Animated.View style={press.style}>
        <Pressable
          {...press.handlers}
          disabled={!onPress}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          accessibilityLabel={`${label.name} : ${shown ? `${formatRating(category.value)} sur 10` : 'pas encore assez de notes'}`}
          className={`gap-1.5 rounded-xl border-2 px-2.5 pb-2.5 pt-1.5 ${colors.box}`}
        >
          <View className="flex-row items-baseline justify-between gap-1">
            <Text className={`font-display-bold text-sm tracking-widest ${colors.name}`}>
              {label.short}
            </Text>
            <Text
              className={`font-display text-3xl leading-8 ${colors.value} ${shown ? '' : 'opacity-60'}`}
            >
              {formatRating(category.value)}
            </Text>
          </View>
          {/* Slanted like the buttons: the track, and the value filling it. */}
          <View
            style={{
              height: 6,
              borderRadius: 2,
              overflow: 'hidden',
              transform: [{ skewX: '-20deg' }],
            }}
          >
            <View
              style={{ position: 'absolute', inset: 0, backgroundColor: gauge, opacity: 0.2 }}
            />
            <Animated.View
              style={{
                height: '100%',
                backgroundColor: gauge,
                width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              }}
            />
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}
