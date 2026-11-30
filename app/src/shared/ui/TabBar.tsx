import type { ReactNode } from 'react';
import {
  Pressable,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';

/**
 * The bottom navigation bar of the mock-ups. Generic: the routes layout says which tabs exist
 * and wires them to the router (expo-router's headless tabs pass `isFocused` and `onPress`).
 * Keeps clear of the home bar, and centers its tabs on wide web screens.
 */
export function TabBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="border-t border-line bg-surface">
      <View
        accessibilityRole="tablist"
        style={style}
        className="h-[68px] w-full max-w-md flex-row items-center self-center"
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
};

export function Tab({ label, icon, isFocused = false, soon = false, ...pressable }: TabProps) {
  const { colors } = useTheme();
  const color = isFocused ? colors.brand : colors['ink-muted'];
  return (
    <Pressable
      {...pressable}
      accessibilityRole="tab"
      accessibilityLabel={soon ? `${label}, bientôt disponible` : label}
      accessibilityState={{ selected: isFocused, disabled: soon }}
      disabled={soon || pressable.disabled}
      className={`min-h-11 flex-1 items-center justify-center gap-1 ${soon ? 'opacity-50' : ''}`}
    >
      <Icon name={icon} color={color} />
      <Text
        className={`text-[11px] ${isFocused ? 'font-body-semibold text-brand' : 'font-body text-ink-muted'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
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

/** "Noter, 4 à faire": the count read out with the label, since the badge itself is hidden. */
export function withCount(label: string, count: number): string {
  return count > 0 ? `${label}, ${count} à faire` : label;
}
