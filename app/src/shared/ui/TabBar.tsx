import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/shared/theme';

import { withCount, withNews } from './badgeLabel';
import { Icon, type IconName } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { NewBadge } from './NewBadge';

/**
 * The bottom navigation bar. Generic: the routes layout says which tabs exist and wires them to
 * the router (expo-router's headless tabs pass `isFocused` and `onPress`). Since #233 it floats:
 * a rounded bar lifted off the page edges, the central action rising out of it. Keeps clear of
 * the home bar, and centers its tabs on wide web screens.
 */
export function TabBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="bg-canvas px-3 pb-2 pt-1">
      <View
        accessibilityRole="tablist"
        style={[
          {
            shadowColor: colors.ink,
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          },
          style,
        ]}
        className="h-16 w-full max-w-md flex-row items-center self-center rounded-[28px] border border-line bg-surface px-1"
      >
        {children}
      </View>
    </SafeAreaView>
  );
}

type TabProps = Omit<PressableProps, 'children'> & {
  label: string;
  icon: IconName;
  isFocused?: boolean;
  /** A tab whose screen does not exist yet: shown, so the bar keeps its final shape, but inactive. */
  soon?: boolean;
  /** What is new behind the tab, e.g. "nouvelle carte": a "NEW" sticker on the icon; null for none. */
  news?: string | null;
  /** What waits behind the tab, e.g. invitations: a count on the icon, hidden at 0. */
  badge?: number;
};

export function Tab({
  label,
  icon,
  isFocused = false,
  soon = false,
  news = null,
  badge = 0,
  ...pressable
}: TabProps) {
  const { colors } = useTheme();
  const color = isFocused ? colors.brand : colors['ink-muted'];
  const bounce = useFocusBounce(isFocused);
  return (
    <Pressable
      {...pressable}
      accessibilityRole="tab"
      accessibilityLabel={
        soon ? `${label}, bientôt disponible` : withCount(withNews(label, news), badge)
      }
      accessibilityState={{ selected: isFocused, disabled: soon }}
      disabled={soon || pressable.disabled}
      className={`min-h-11 flex-1 items-center justify-center gap-1 ${soon ? 'opacity-50' : ''}`}
    >
      {/* Styled inline: className is not applied to Animated views. */}
      <Animated.View style={{ transform: [{ scale: bounce }] }}>
        <View className={`rounded-full px-3 py-1 ${isFocused ? 'bg-raised' : ''}`}>
          <Icon name={icon} color={color} />
        </View>
        {news ? (
          <View className="absolute -right-3 -top-2">
            <NewBadge />
          </View>
        ) : badge > 0 ? (
          <View className="absolute -right-0.5 -top-1.5">
            <CountBadge count={badge} />
          </View>
        ) : null}
      </Animated.View>
      <Text
        className={`text-[11px] ${isFocused ? 'font-body-semibold text-brand' : 'font-body text-ink-muted'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * A small spring when a tab becomes the active one (#233): the icon swells and settles. None
 * when motion is reduced, nor on the first render.
 */
function useFocusBounce(isFocused: boolean) {
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const was = useRef(isFocused);
  useEffect(() => {
    const became = isFocused && !was.current;
    was.current = isFocused;
    if (!became || reduced) return;
    scale.setValue(0.8);
    const spring = Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: NATIVE_DRIVER,
    });
    spring.start();
    return () => spring.stop();
  }, [isFocused, reduced, scale]);
  return scale;
}

/**
 * The raised round button in the middle of the bar: the main action of the app. `badge`: a
 * count shown on it (players left to rate), hidden at 0.
 */
export function TabAction({
  label,
  icon,
  soon = false,
  badge = 0,
  ...pressable
}: Omit<PressableProps, 'children'> & {
  label: string;
  icon: IconName;
  soon?: boolean;
  badge?: number;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-1 items-center">
      <Pressable
        {...pressable}
        accessibilityRole="button"
        accessibilityLabel={soon ? `${label}, bientôt disponible` : withCount(label, badge)}
        accessibilityState={{ disabled: soon }}
        disabled={soon || pressable.disabled}
        className="-mt-7 h-[58px] w-[58px] items-center justify-center rounded-full border-[5px] border-canvas bg-highlight"
      >
        <Icon name={icon} color={colors['on-highlight']} size={26} strokeWidth={2.4} />
        {badge > 0 ? (
          <View className="absolute -right-1.5 -top-1.5">
            <CountBadge count={badge} />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

/** A small round count, e.g. the players left to rate. */
export function CountBadge({ count }: { count: number }) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      className="h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5"
    >
      <Text className="font-body-bold text-[11px] text-canvas">{count > 99 ? '99+' : count}</Text>
    </View>
  );
}
