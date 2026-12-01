import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { categoryLabel } from '../model/categoryLabel';
import { formatRating } from '../model/cardDisplay';

type Category = components['schemas']['CategoryResponse'];

/** Delay between two cells coming in, in ms: a quick wave, over in a quarter of a second. */
const STAGGER_MS = 45;

/**
 * The six radar categories on the card, in a 3 × 2 grid as on a FUT card (#138): short name
 * and value, "–" while a category has fewer than three raters (RG-09). The cells come in one
 * after the other each time the values change (a new period), so the eye sees them update.
 */
export function CategoryGrid({
  categories,
  tone,
}: {
  categories: readonly Category[];
  /** `surface` on the phone's panel, `highlight` on the yellow desktop card. */
  tone: 'surface' | 'highlight';
}) {
  const reduced = useReducedMotion();
  // One value per cell, recreated when the number of categories changes.
  const [cells] = useState(() => categories.map(() => new Animated.Value(1)));
  const signature = categories.map((category) => `${category.code}:${category.value}`).join('|');

  useEffect(() => {
    if (reduced) return;
    cells.forEach((cell) => cell.setValue(0));
    Animated.stagger(
      STAGGER_MS,
      cells.map((cell) =>
        Animated.spring(cell, {
          toValue: 1,
          speed: 18,
          bounciness: 6,
          useNativeDriver: NATIVE_DRIVER,
        }),
      ),
    ).start();
  }, [signature, reduced, cells]);

  const name = tone === 'highlight' ? 'text-on-highlight' : 'text-ink-muted';
  const value = tone === 'highlight' ? 'text-on-highlight' : 'text-ink';
  return (
    <View className="flex-row flex-wrap" accessibilityRole="summary">
      {categories.map((category, index) => {
        const label = categoryLabel(category.code, category.name);
        const cell = cells[index];
        const style = cell
          ? {
              opacity: cell,
              transform: [
                { translateY: cell.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
              ],
            }
          : undefined;
        return (
          <Animated.View key={category.code ?? index} style={[{ width: '33.333%' }, style]}>
            <View
              accessible
              accessibilityLabel={`${label.name} ${category.shown ? formatRating(category.value) : 'masquée'}`}
              className="flex-row items-baseline gap-1.5 py-1"
            >
              <Text className={`font-body-bold text-xs tracking-wide ${name}`}>{label.short}</Text>
              <Text className={`font-display-bold text-xl ${value}`}>
                {formatRating(category.value)}
              </Text>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}
