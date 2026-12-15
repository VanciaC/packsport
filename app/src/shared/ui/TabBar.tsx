import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Platform,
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
import { ENTER_MS, NATIVE_DRIVER, useReducedMotion } from './motion';
import { NewBadge } from './NewBadge';

/**
 * The bottom navigation bar. Generic: the routes layout says which tabs exist and wires them to
 * the router (expo-router's headless tabs pass `isFocused` and `onPress`). Since #233 it floats:
 * a rounded bar lifted off the page edges, the central action rising out of it. Keeps clear of
 * the home bar, and centers its tabs on wide web screens.
 * <p>
 * #254: the tabs before the central action and those after it fill two halves of equal width, so
 * the action stays in the middle of the bar while the active tab grows on either side.
 */
export function TabBar({
  children,
  style,
  hidden = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** A page that needs the whole window (the card editor, #319), with its own way back. */
  hidden?: boolean;
}) {
  const { colors } = useTheme();
  const items = Children.toArray(children);
  const middle = items.findIndex(isActionTrigger);
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      className="bg-canvas px-3 pb-2 pt-1"
      // Still there: it declares the routes.
      style={hidden ? { display: 'none' } : undefined}
    >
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
        {middle < 0 ? (
          children
        ) : (
          <>
            <View className="flex-1 flex-row items-center">{items.slice(0, middle)}</View>
            {items[middle]}
            <View className="flex-1 flex-row items-center">{items.slice(middle + 1)}</View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

/** The router's trigger wrapping the central action: `<TabTrigger asChild><TabAction /></TabTrigger>`. */
function isActionTrigger(item: ReturnType<typeof Children.toArray>[number]): boolean {
  if (!isValidElement(item)) return false;
  const inner = (item.props as { children?: ReactNode }).children;
  return isValidElement(inner) && inner.type === TabAction;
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

/** How much wider than the others the active tab grows, to fit its label next to its icon. */
const ACTIVE_GROW = 2.4;

/**
 * On the web, the pill gets a compositing layer of its own. Without it, Chrome on Android left
 * the edges of the pill painted where it had been, a trail that stayed for seconds in the PWA:
 * the pill is skewed and resized every frame, and the browser missed some of the pixels to
 * repaint. On its own layer, moving or removing it never leaves anything behind.
 */
const OWN_LAYER = (Platform.OS === 'web' ? { willChange: 'transform, opacity' } : {}) as ViewStyle;

/**
 * A tab of the bar (#242). The active one is a slanted pill in the brand colour, like the app's
 * buttons and the stripe of its section titles, with its icon and its name; the others show their
 * icon alone. Switching tabs, the new pill widens with a spring, its name fades in and its icon
 * bounces; under reduced motion it simply appears. Screen readers announce every tab by name.
 */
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
  const bounce = useFocusBounce(isFocused);
  const open = useOpenAnimation(isFocused);
  const color = isFocused ? colors['on-brand'] : colors['ink-muted'];
  return (
    // Animated views are styled inline: className is not applied to them.
    <Animated.View
      style={{
        flexGrow: open.interpolate({ inputRange: [0, 1], outputRange: [1, ACTIVE_GROW] }),
        flexBasis: 0,
      }}
    >
      <Pressable
        {...pressable}
        accessibilityRole="tab"
        accessibilityLabel={
          soon ? `${label}, bientôt disponible` : withCount(withNews(label, news), badge)
        }
        accessibilityState={{ selected: isFocused, disabled: soon }}
        disabled={soon || pressable.disabled}
        className={`min-h-11 items-center justify-center ${soon ? 'opacity-50' : ''}`}
      >
        <View className="h-10 flex-row items-center justify-center gap-1.5 px-3">
          {/* The pill, slanted like the app's buttons; behind the content, which stays upright. */}
          {isFocused ? (
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                borderRadius: 12,
                backgroundColor: colors.brand,
                opacity: open,
                transform: [{ skewX: '-12deg' }],
                ...OWN_LAYER,
              }}
            />
          ) : null}
          <Animated.View style={{ transform: [{ scale: bounce }] }}>
            <Icon name={icon} color={color} size={22} strokeWidth={isFocused ? 2.4 : 2} />
            {news ? (
              <View className="absolute -right-4 -top-3">
                <NewBadge />
              </View>
            ) : badge > 0 ? (
              <View className="absolute -right-2.5 -top-2.5">
                <CountBadge count={badge} />
              </View>
            ) : null}
          </Animated.View>
          {isFocused ? (
            <Animated.View style={{ flexShrink: 1, opacity: open }}>
              <Text
                numberOfLines={1}
                importantForAccessibility="no"
                className="font-display-bold text-sm uppercase tracking-wide text-on-brand"
              >
                {label}
              </Text>
            </Animated.View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

/**
 * 0 to 1 as a tab becomes the active one: drives its width and the fade of its pill and name.
 * Already open on the first render, and no animation when motion is reduced. Width cannot move
 * on the native driver, so this one runs on the JavaScript thread.
 * <p>
 * A short ease-out rather than a spring: the spring overshot and took about a second to settle,
 * relaying out the whole bar on every frame. The icon's bounce keeps the springy feel.
 */
function useOpenAnimation(isFocused: boolean) {
  const reduced = useReducedMotion();
  const [open] = useState(() => new Animated.Value(isFocused ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      open.setValue(isFocused ? 1 : 0);
      return;
    }
    const animation = Animated.timing(open, {
      toValue: isFocused ? 1 : 0,
      duration: ENTER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [isFocused, reduced, open]);
  return open;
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
    <View className="w-20 items-center">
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
