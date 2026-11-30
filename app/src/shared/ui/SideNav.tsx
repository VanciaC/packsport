import type { ReactNode } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { CountBadge, withCount } from './TabBar';
import { Logo } from './Logo';

/**
 * The left sidebar of the desktop mock-up (#123), the wide-screen counterpart of `TabBar`:
 * the logo, one entry per section, and a `footer` block at the bottom. Generic like
 * `TabBar`: the routes layout wires the entries to the router.
 *
 * expo-router's `TabList asChild` hands its own row style to its child; the sidebar is a
 * column, so that style is not applied.
 */
export function SideNav({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <View
      accessibilityRole="tablist"
      className="w-60 shrink-0 gap-1.5 border-r border-line bg-surface px-4 py-6"
    >
      <View className="px-2.5 pb-4">
        <Logo />
      </View>
      {children}
      <View className="min-h-6 flex-1" />
      {footer}
    </View>
  );
}

type ItemProps = Omit<PressableProps, 'children'> & {
  label: string;
  icon: IconName;
  isFocused?: boolean;
  /** A section whose screen does not exist yet: shown, but inactive. */
  soon?: boolean;
  /** A count shown at the end of the entry (players left to rate), hidden at 0. */
  badge?: number;
};

export function SideNavItem({
  label,
  icon,
  isFocused = false,
  soon = false,
  badge = 0,
  ...pressable
}: ItemProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      {...pressable}
      accessibilityRole="tab"
      accessibilityLabel={soon ? `${label}, bientôt disponible` : withCount(label, badge)}
      accessibilityState={{ selected: isFocused, disabled: soon }}
      disabled={soon || pressable.disabled}
      className={`h-11 flex-row items-center gap-3 rounded-xl px-3 ${
        isFocused ? 'bg-raised' : 'active:bg-raised'
      } ${soon ? 'opacity-50' : ''}`}
    >
      <Icon name={icon} size={20} color={isFocused ? colors.brand : colors['ink-muted']} />
      <Text
        className={`text-sm ${isFocused ? 'font-body-bold text-brand' : 'font-body-medium text-ink-muted'}`}
      >
        {label}
      </Text>
      {badge > 0 ? (
        <View className="ml-auto">
          <CountBadge count={badge} />
        </View>
      ) : null}
    </Pressable>
  );
}
