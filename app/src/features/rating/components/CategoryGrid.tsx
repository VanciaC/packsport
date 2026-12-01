import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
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
  const press = usePressScale(0.94);
  const label = categoryLabel(category.code, category.name);
  const colors = TILE[tone][active ? 'active' : 'idle'];
  const shown = category.shown ?? false;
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
          className={`items-center rounded-xl border-2 px-1 py-2 ${colors.box}`}
        >
          <Text className={`font-body-bold text-[11px] tracking-widest ${colors.name}`}>
            {label.short}
          </Text>
          <Text
            className={`font-display-bold text-2xl leading-7 ${colors.value} ${shown ? '' : 'opacity-60'}`}
          >
            {formatRating(category.value)}
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}
