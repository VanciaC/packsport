import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';

import { useTheme } from '@/shared/theme';

import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { useScreenScroll } from './screenScroll';
import { SideScroll } from './SideScroll';

/**
 * `dot`: a small red dot after the label, for news on that option (a new match card). `detail`:
 * a figure after it in the score digits, e.g. "7/11" badges of a family (#56), "15" wins.
 */
export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  dot?: boolean;
  detail?: string;
};

/** Space between the pill's border and the options (the `p-1` class). */
const INSET = 4;

/** Below this width, an option gets smaller text on up to two lines ("Dernier / match"). */
const TIGHT_SEGMENT = 96;

/**
 * A row of mutually exclusive choices in one pill, e.g. the period of the card. Read as a
 * group of radio buttons by screen readers. The filled highlight slides to the chosen option
 * (#138), so the eye follows the change; nothing is highlighted while no option matches. What the
 * choice shows may be shorter: the page is held steady while it changes (`keepSteady`), wherever
 * the pill is, so the scroll never snaps.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange: onPick,
  label,
  disabled = false,
  fit = 'equal',
}: {
  options: readonly SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** What the choice is about, read before the options, e.g. "Période". */
  label: string;
  disabled?: boolean;
  /**
   * `equal`: the options share the width. `content` (#56): each takes the width of its text,
   * stretched to fill the row when there is room; when there isn't, the row scrolls sideways,
   * the chosen one brought to the middle. For the filters of a list (badge families, match
   * results).
   */
  fit?: 'equal' | 'content';
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const screen = useScreenScroll();
  const onChange = (next: T) => {
    if (next !== value) screen?.keepSteady();
    onPick(next);
  };
  const index = options.findIndex((option) => option.value === value);
  const segment = options.length > 0 ? (width - INSET * 2) / options.length : 0;
  // Four options on a phone: a word cut ("Dernie…") is worse than a second line.
  const tight = segment > 0 && segment < TIGHT_SEGMENT;

  useEffect(() => {
    if (index < 0 || segment === 0) return;
    const target = index * segment;
    if (reduced) {
      offset.setValue(target);
      return;
    }
    Animated.spring(offset, {
      toValue: target,
      speed: 20,
      bounciness: 6,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [index, segment, reduced, offset]);

  const onLayout = (event: LayoutChangeEvent) => {
    const first = width === 0;
    setWidth(event.nativeEvent.layout.width);
    // On the first layout the highlight starts in place, without sliding in from the left.
    if (first && index >= 0) {
      offset.setValue(index * ((event.nativeEvent.layout.width - INSET * 2) / options.length));
    }
  };

  if (fit === 'content') {
    return (
      <ScrollingSegmented
        viewWidth={width}
        options={options}
        value={value}
        onChange={onChange}
        label={label}
        disabled={disabled}
        onLayout={onLayout}
      />
    );
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={onLayout}
      className={`flex-row rounded-full border border-line bg-surface p-1 ${disabled ? 'opacity-60' : ''}`}
    >
      {index >= 0 && segment > 0 ? (
        // Styled inline: className is not applied to Animated views.
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: INSET,
            bottom: INSET,
            left: INSET,
            width: segment,
            borderRadius: 999,
            backgroundColor: colors.brand,
            transform: [{ translateX: offset }],
          }}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={spoken(option)}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            className={`min-h-9 min-w-0 flex-1 flex-row items-center justify-center gap-1.5 rounded-full ${
              tight ? 'px-1.5' : 'px-3'
            } ${selected ? '' : 'active:bg-raised'}`}
          >
            <Text
              numberOfLines={tight ? 2 : 1}
              className={`flex-shrink text-center font-body-semibold ${tight ? 'text-xs leading-4' : 'text-sm'} ${
                selected ? 'text-on-brand' : 'text-ink-muted'
              }`}
            >
              {option.label}
            </Text>
            <Extras option={option} selected={selected} />
          </Pressable>
        );
      })}
    </View>
  );
}

function spoken<T extends string>(option: SegmentedOption<T>): string {
  return [option.label, option.detail, option.dot ? 'nouveau' : null].filter(Boolean).join(', ');
}

/** The figure and the news dot after an option's label. */
function Extras<T extends string>({
  option,
  selected,
}: {
  option: SegmentedOption<T>;
  selected: boolean;
}) {
  return (
    <>
      {option.detail ? (
        <Text
          className={`font-display-bold text-sm ${selected ? 'text-on-brand' : 'text-ink-muted'}`}
        >
          {option.detail}
        </Text>
      ) : null}
      {option.dot ? <View className="h-2 w-2 rounded-full bg-danger" /> : null}
    </>
  );
}

type Place = { x: number; width: number };

/**
 * The same pill with options at their own width (#56): stretched to fill the row, or the row
 * scrolling sideways, with an arrow on the side that goes on (`SideScroll`); the highlight slides and stretches to the chosen one, brought to the middle.
 */
function ScrollingSegmented<T extends string>({
  viewWidth,
  options,
  value,
  onChange,
  label,
  disabled,
  onLayout,
}: {
  viewWidth: number;
  options: readonly SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
  disabled: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [places, setPlaces] = useState<Record<string, Place>>({});
  // Left and width both move: on the JavaScript thread, the width can't use the native driver.
  const [left] = useState(() => new Animated.Value(0));
  const [size] = useState(() => new Animated.Value(0));
  const shownOnce = useRef(false);
  const place = value === null ? undefined : places[value];

  useEffect(() => {
    if (!place) return;
    // The chosen one in the middle of the row, as far as the row goes.
    const middle = place.x - (viewWidth - place.width) / 2;
    scroll.current?.scrollTo({ x: Math.max(0, middle), animated: shownOnce.current && !reduced });
    if (reduced || !shownOnce.current) {
      shownOnce.current = true;
      left.setValue(place.x);
      size.setValue(place.width);
      return;
    }
    const spring = { speed: 20, bounciness: 6, useNativeDriver: false };
    Animated.parallel([
      Animated.spring(left, { toValue: place.x, ...spring }),
      Animated.spring(size, { toValue: place.width, ...spring }),
    ]).start();
  }, [place, reduced, left, size, viewWidth]);

  return (
    <View
      onLayout={onLayout}
      // Clipped to the pill: scrolled, the highlight never sticks out of its round ends.
      className={`overflow-hidden rounded-full border border-line bg-surface ${disabled ? 'opacity-60' : ''}`}
    >
      <SideScroll
        scrollRef={scroll}
        on="surface"
        contentClassName="min-w-full flex-row p-1"
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
      >
        {place ? (
          // Styled inline: className is not applied to Animated views.
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: INSET,
              bottom: INSET,
              left,
              width: size,
              borderRadius: 999,
              backgroundColor: colors.brand,
            }}
          />
        ) : null}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={spoken(option)}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              onLayout={(event) => {
                const { x, width } = event.nativeEvent.layout;
                setPlaces((current) => ({ ...current, [option.value]: { x, width } }));
              }}
              className={`min-h-9 grow flex-row items-center justify-center gap-1.5 rounded-full px-4 ${
                selected ? '' : 'active:bg-raised'
              }`}
            >
              <Text
                numberOfLines={1}
                className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink-muted'}`}
              >
                {option.label}
              </Text>
              <Extras option={option} selected={selected} />
            </Pressable>
          );
        })}
      </SideScroll>
    </View>
  );
}
