import { useEffect, useId, useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';

const TRACK = { width: 56, height: 32 };
const THUMB = 24;
/** How much wider the thumb gets under a finger. */
const STRETCH = 6;
const INSET = (TRACK.height - THUMB) / 2;

type SwitchProps = {
  label: string;
  icon: IconName;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

/** A value that springs from 0 to 1 and back, at once with reduced motion. */
function useSpring(on: boolean, bounciness: number, native = NATIVE_DRIVER) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    const toValue = on ? 1 : 0;
    if (reduced) value.setValue(toValue);
    else
      Animated.spring(value, { toValue, speed: 20, bounciness, useNativeDriver: native }).start();
  }, [on, reduced, value, bounciness, native]);
  return value;
}

const between = (value: Animated.Value, from: number, to: number) =>
  value.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

/**
 * A setting, on or off, e.g. "Signer ma note" (redrawn in #336): a tile with its picture and what it
 * does. The whole tile is the target. On, it lights up and its picture tilts; the thumb has a tick
 * or a cross, so the state never rests on colour alone.
 */
export function Toggle({
  label,
  detail,
  icon,
  value,
  onChange,
  disabled = false,
}: SwitchProps & {
  /** What it does, in a few words. */
  detail?: string;
}) {
  const { colors } = useTheme();
  const id = useId();
  const [held, setHeld] = useState(false);
  const on = useSpring(value, 9);
  const press = useSpring(held, 4);
  return (
    <Pressable
      {...switchProps({ label, value, onChange, disabled })}
      {...(detail ? { 'aria-describedby': id } : null)}
      onPressIn={() => setHeld(true)}
      onPressOut={() => setHeld(false)}
      className={disabled ? 'opacity-50' : ''}
    >
      {/* Styled inline: className is not applied to Animated views. */}
      <Animated.View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 64,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 18,
          borderWidth: 2,
          overflow: 'hidden',
          borderColor: value ? colors.brand : colors.line,
          backgroundColor: colors.raised,
          transform: [{ scale: between(press, 1, 0.98) }],
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: on }}
        >
          <Light colour={colors.brand} />
        </Animated.View>
        <Animated.View
          style={{
            width: 42,
            height: 42,
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 13,
            backgroundColor: value ? colors.brand : colors.canvas,
            transform: [
              {
                rotate: on.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-6deg'] }),
              },
              { scale: between(on, 1, 1.06) },
            ],
          }}
        >
          <Icon name={icon} size={22} color={value ? colors['on-brand'] : colors['ink-muted']} />
        </Animated.View>
        <View className="min-w-0 flex-1">
          <Text className="font-body-semibold text-[15px] leading-5 text-ink">{label}</Text>
          {detail ? (
            <Text nativeID={id} className="font-body text-[13px] leading-[17px] text-ink-muted">
              {detail}
            </Text>
          ) : null}
        </View>
        <Track value={value} held={held} slide={on} />
      </Animated.View>
    </Pressable>
  );
}

/** The light of a tile that is on, from its picture. */
function Light({ colour }: { colour: string }) {
  const id = useId();
  // The dark brand colour of the light theme needs less to show.
  const strength = useTheme().scheme === 'dark' ? 0.22 : 0.1;
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={colour} stopOpacity={strength} />
          <Stop offset="0.8" stopColor={colour} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** The switch itself: its thumb stretches under the finger, then slides. */
function Track({ value, held, slide }: { value: boolean; held: boolean; slide: Animated.Value }) {
  const { colors } = useTheme();
  // A width cannot be animated natively.
  const stretch = useSpring(held, 0, false);
  return (
    <View
      style={{
        ...TRACK,
        flexShrink: 0,
        borderRadius: TRACK.height / 2,
        borderWidth: 2,
        borderColor: value ? colors.brand : colors['ink-muted'],
        backgroundColor: value ? colors.brand : colors.canvas,
        boxShadow: value ? `0 0 14px ${colors.brand}66` : undefined,
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: INSET - 2,
          left: INSET - 2,
          width: THUMB,
          height: THUMB,
          transform: [{ translateX: between(slide, 0, TRACK.width - THUMB - 2 * INSET) }],
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            // Towards the side it is about to go to.
            [value ? 'right' : 'left']: 0,
            width: between(stretch, THUMB, THUMB + STRETCH),
            height: THUMB,
            borderRadius: THUMB / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: value ? colors['on-brand'] : colors['ink-muted'],
          }}
        >
          <Icon
            name={value ? 'check' : 'close'}
            size={14}
            strokeWidth={3.4}
            color={value ? colors.brand : colors.canvas}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const TICK = 20;

/**
 * The same on one line, e.g. "Voile" in the card editor (#336): a pill that lights up, where a tick
 * slides in. `tint`: the colours it takes when on; the brand's by default.
 */
export function TogglePill({
  label,
  icon,
  value,
  onChange,
  disabled = false,
  tint,
}: SwitchProps & { tint?: { fill: string; on: string } }) {
  const { colors } = useTheme();
  const [held, setHeld] = useState(false);
  const on = useSpring(value, 6, false);
  const press = useSpring(held, 8);
  const lit = tint ?? { fill: colors.brand, on: colors['on-brand'] };
  const ink = value ? lit.on : colors['ink-muted'];
  return (
    <Pressable
      {...switchProps({ label, value, onChange, disabled })}
      onPressIn={() => setHeld(true)}
      onPressOut={() => setHeld(false)}
      className={`shrink-0 ${disabled ? 'opacity-50' : ''}`}
    >
      <Animated.View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: 44,
          paddingLeft: 12,
          paddingRight: 14,
          borderRadius: 22,
          borderWidth: 2,
          borderColor: value ? lit.fill : colors['ink-muted'],
          backgroundColor: value ? lit.fill : colors.raised,
          boxShadow: value ? `0 3px 14px ${lit.fill}55` : undefined,
          transform: [{ scale: between(press, 1, 0.94) }],
        }}
      >
        <Icon name={icon} size={19} color={ink} />
        <Text
          numberOfLines={1}
          className="ml-2 font-body-semibold text-sm"
          style={{ color: value ? lit.on : colors.ink }}
        >
          {label}
        </Text>
        <Animated.View
          style={{
            width: between(on, 0, TICK),
            opacity: on,
            overflow: 'hidden',
            alignItems: 'flex-end',
          }}
        >
          <Icon name="check" size={15} strokeWidth={3.4} color={ink} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const switchProps = ({
  label,
  value,
  onChange,
  disabled,
}: Pick<SwitchProps, 'label' | 'value' | 'onChange'> & { disabled: boolean }) => ({
  accessibilityRole: 'switch' as const,
  accessibilityLabel: label,
  accessibilityState: { checked: value, disabled },
  // React Native Web does not read the state above.
  'aria-checked': value,
  disabled,
  onPress: () => onChange(!value),
  ...spaceBar(() => onChange(!value), disabled),
});

/** On the web, a switch answers the space bar too; React Native Web only gives it Enter. */
function spaceBar(onPress: () => void, disabled: boolean): object {
  if (Platform.OS !== 'web' || disabled) return {};
  return {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      onPress();
    },
  };
}
