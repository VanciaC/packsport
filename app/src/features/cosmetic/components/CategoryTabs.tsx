import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Pressable, Text, View, type ScrollView } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, SideScroll, useReducedMotion, type IconName } from '@/shared/ui';

import { CATEGORIES, type Category } from '../model/editor';

const ICONS: Record<Category, IconName> = {
  FAVOURITES: 'heart',
  FRAME: 'frame',
  BACKGROUND: 'picture',
  AURA: 'aura',
  ACCENT: 'drop',
  RATING: 'plate',
  TITLE: 'crest',
  MYTHIC: 'spark',
};

/** The narrowest a tab gets: below, the row scrolls sideways. */
const NARROWEST = 72;

/**
 * What to change on the card (#319), a tab each with its picture. The yellow block slides to the
 * chosen one, brought to the middle when the row is longer than the window, with an arrow where it goes on. A red dot for a new
 * piece inside.
 */
export function CategoryTabs({
  value,
  onChange,
  news,
}: {
  value: Category;
  onChange: (value: Category) => void;
  news: ReadonlySet<Category>;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [room, setRoom] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const placed = useRef(false);
  const tab = Math.max(NARROWEST, room / CATEGORIES.length);
  const index = CATEGORIES.findIndex((category) => category.value === value);

  useEffect(() => {
    if (room === 0) return;
    const target = index * tab;
    const still = reduced || !placed.current;
    placed.current = true;
    scroll.current?.scrollTo({ x: Math.max(0, target - (room - tab) / 2), animated: !still });
    if (still) {
      offset.setValue(target);
      return;
    }
    Animated.spring(offset, {
      toValue: target,
      speed: 20,
      bounciness: 6,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [index, tab, room, reduced, offset]);

  return (
    <View onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      <SideScroll scrollRef={scroll} on="surface">
        <View
          accessibilityRole="tablist"
          accessibilityLabel="Ce que tu changes"
          className="flex-row"
          style={{ width: tab * CATEGORIES.length }}
        >
          {/* Styled inline: className is not applied to Animated views. */}
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 3,
              width: tab - 6,
              borderRadius: 14,
              backgroundColor: colors.brand,
              transform: [{ translateX: offset }],
            }}
          />
          {CATEGORIES.map((category) => {
            const selected = category.value === value;
            const fresh = news.has(category.value);
            return (
              <Pressable
                key={category.value}
                accessibilityRole="tab"
                accessibilityLabel={`${category.label}${fresh ? ', nouveau' : ''}`}
                aria-selected={selected}
                onPress={() => onChange(category.value)}
                className="h-14 items-center justify-center gap-0.5"
                style={{ width: tab }}
              >
                <View>
                  <Icon
                    name={ICONS[category.value]}
                    size={23}
                    color={selected ? colors['on-brand'] : colors['ink-muted']}
                  />
                  {fresh ? (
                    <View className="absolute -right-2 -top-0.5 h-2 w-2 rounded-full bg-danger" />
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  className={`font-body-semibold text-xs ${
                    selected ? 'text-on-brand' : 'text-ink-muted'
                  }`}
                >
                  {category.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SideScroll>
    </View>
  );
}
