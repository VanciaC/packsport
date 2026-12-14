import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { THIN_SCROLLBAR } from './PickList';
import { usePressScale } from './usePressScale';

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  /** A second line, e.g. the position an atout suits. */
  detail?: string;
  /** Something to see before the mark, e.g. the level of a badge (#307). */
  aside?: ReactNode;
  /** Framed and lit even when not chosen: an option that stands out (a rare badge, #307). */
  featured?: boolean;
};

/** Rows shown at first, and added each time the end of the list gets close (#307). */
const BATCH = 8;
/** How long the next rows show as loading rows before they appear, in ms: seen, not waited for. */
const LOADING_MS = 450;
/** How close to the end of the list, in px, the next rows start loading. */
const NEAR_END = 80;
/** A row's height and the gap under it, until the first row is measured. */
const ROW_GUESS = { dense: 52, normal: 64 } as const;
const GAP = 8;

/**
 * One choice among many, as a list (#146): positions, atouts (there may be many once
 * achievements unlock them). Each row shows its label, an optional detail, and a round mark
 * on the right that fills with a tick when chosen; the chosen row is framed in the brand
 * colour. Read as a group of radio buttons.
 */
export function ChoiceList<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled = false,
  dense = false,
  scrollFrom,
}: {
  options: readonly ChoiceOption<T>[];
  /** Null while nothing is chosen. */
  value: T | null;
  onChange: (value: T) => void;
  /** What the choice is about, read before the options, e.g. "Poste préféré". */
  label: string;
  disabled?: boolean;
  /** Shorter rows, for pages that should fit on one screen. */
  dense?: boolean;
  /**
   * #307: from this many options, the list scrolls inside its own frame, showing that many rows
   * and a half (the half says it goes on), and its rows arrive by batches as the end gets close.
   */
  scrollFrom?: number;
}) {
  const scrolls = scrollFrom !== undefined && options.length >= scrollFrom;
  // Enough rows to reach the chosen one, so it is never hidden behind "more".
  const chosen = options.findIndex((option) => option.value === value);
  const [count, setCount] = useState(Math.max(BATCH, chosen + 1));
  const [loading, setLoading] = useState(false);
  const [row, setRow] = useState<number>(dense ? ROW_GUESS.dense : ROW_GUESS.normal);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const shown = scrolls ? options.slice(0, count) : options;
  const more = scrolls && count < options.length;

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    if (!more || loading) return;
    if (contentOffset.y + layoutMeasurement.height < contentSize.height - NEAR_END) return;
    setLoading(true);
    timer.current = setTimeout(() => {
      setCount((current) => current + BATCH);
      setLoading(false);
    }, LOADING_MS);
  };

  const rows = shown.map((option, index) => (
    <View
      key={option.value}
      onLayout={
        index === 0 ? (event) => setRow(Math.round(event.nativeEvent.layout.height)) : undefined
      }
    >
      <Row
        option={option}
        selected={option.value === value}
        disabled={disabled}
        dense={dense}
        onPress={() => onChange(option.value)}
      />
    </View>
  ));

  if (!scrolls) {
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel={label} className="gap-2">
        {rows}
      </View>
    );
  }
  return (
    <ScrollView
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      nestedScrollEnabled
      onScroll={onScroll}
      scrollEventThrottle={64}
      style={{ maxHeight: (row + GAP) * (scrollFrom + 0.5) }}
      className={`-mx-1 ${THIN_SCROLLBAR}`}
      contentContainerClassName="gap-2 px-1"
    >
      {rows}
      {more ? <LoadingRow dense={dense} pulse={loading} /> : null}
    </ScrollView>
  );
}

/** A row still to come, at the end of a long list: it pulses while the next rows load. */
function LoadingRow({ dense, pulse }: { dense: boolean; pulse: boolean }) {
  const reduced = useReducedMotion();
  const [glow] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    if (!pulse || reduced) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 350, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(glow, { toValue: 0.5, duration: 350, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced, glow]);
  return (
    <Animated.View
      accessibilityLabel="Chargement"
      style={{ opacity: glow, height: dense ? ROW_GUESS.dense - 8 : ROW_GUESS.normal - 8 }}
    >
      <View className="flex-1 rounded-xl border-2 border-line bg-surface" />
    </Animated.View>
  );
}

function Row<T extends string>({
  option,
  selected,
  disabled,
  dense,
  onPress,
}: {
  option: ChoiceOption<T>;
  selected: boolean;
  disabled: boolean;
  dense: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const press = usePressScale(0.98);
  // The tick pops in when the row is chosen: a small overshoot, like a ball hitting the net.
  const [tick] = useState(() => new Animated.Value(selected ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      tick.setValue(selected ? 1 : 0);
      return;
    }
    Animated.spring(tick, {
      toValue: selected ? 1 : 0,
      speed: 22,
      bounciness: selected ? 14 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [selected, reduced, tick]);

  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="radio"
        accessibilityLabel={option.detail ? `${option.label}, ${option.detail}` : option.label}
        accessibilityState={{ checked: selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        className={`flex-row items-center gap-3 rounded-xl border-2 px-4 ${
          dense ? 'min-h-11 py-1.5' : 'min-h-14 py-2.5'
        } ${
          selected
            ? 'border-brand bg-raised'
            : option.featured
              ? 'border-highlight/40 bg-raised active:bg-surface'
              : 'border-line bg-surface active:bg-raised'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        {/* A bar on the left edge of the chosen row, as on a scoreboard line. */}
        <View
          className={`w-1 rounded-full ${dense ? 'h-6' : 'h-8'} ${selected ? 'bg-brand' : 'bg-line'}`}
        />
        <View className="flex-1">
          <Text
            className={`font-display-bold uppercase tracking-wide ${dense ? 'text-base' : 'text-lg'} ${
              selected ? 'text-brand' : 'text-ink'
            }`}
          >
            {option.label}
          </Text>
          {option.detail ? (
            <Text className="font-body text-xs text-ink-muted">{option.detail}</Text>
          ) : null}
        </View>
        {option.aside}
        <View
          className={`h-7 w-7 items-center justify-center rounded-full border-2 ${
            selected ? 'border-brand' : 'border-line'
          }`}
        >
          <Animated.View
            style={{
              opacity: tick,
              transform: [{ scale: tick }],
              width: 22,
              height: 22,
              borderRadius: 11,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.brand,
            }}
          >
            <Icon name="check" color={colors['on-brand']} size={14} strokeWidth={3} />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
