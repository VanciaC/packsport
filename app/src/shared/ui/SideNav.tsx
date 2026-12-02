import type { ReactNode } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { withCount, withNews } from './badgeLabel';
import { NewBadge } from './NewBadge';
import { CountBadge } from './TabBar';
import { Logo } from './Logo';

/**
 * The left sidebar of the desktop mock-up (#123), the wide-screen counterpart of `TabBar`:
 * the logo, one entry per section, and a `footer` block at the bottom. Generic like
 * `TabBar`: the routes layout wires the entries to the router.
 *
 * expo-router's `TabList asChild` hands its own row style to its child; the sidebar is a
 * column, so that style is not applied.
 */
export function SideNav({
  children,
  footer,
  subtitle,
}: {
  children: ReactNode;
  footer?: ReactNode;
  /** A line under the logo, e.g. the sport. */
  subtitle?: string;
}) {
  return (
    <View
      accessibilityRole="tablist"
      className="w-60 shrink-0 gap-1.5 border-r border-line bg-surface px-4 py-6"
    >
      <View className="gap-1 px-2.5 pb-4">
        <Logo />
        {subtitle ? (
          <Text className="font-body-bold text-[11px] uppercase tracking-widest text-ink-muted">
            {subtitle}
          </Text>
        ) : null}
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
  /** What is new behind the entry, e.g. "nouvelle carte": a "NEW" sticker; null for none. */
  news?: string | null;
};

export function SideNavItem({
  label,
  icon,
  isFocused = false,
  soon = false,
  badge = 0,
  news = null,
  ...pressable
}: ItemProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      {...pressable}
      accessibilityRole="tab"
      accessibilityLabel={
        soon
          ? `${label}, bientôt disponible`
          : news
            ? withNews(label, news)
            : withCount(label, badge)
      }
      accessibilityState={{ selected: isFocused, disabled: soon }}
      disabled={soon || pressable.disabled}
      className={`h-11 flex-row items-center gap-3 rounded-xl px-3 ${
        isFocused ? 'bg-raised' : 'active:bg-raised'
      } ${soon ? 'opacity-50' : ''}`}
    >
      {/* The yellow edge of the open section, like the stripe of a team's kit. */}
      <View
        className={`absolute bottom-2 left-0 top-2 w-1 rounded-full ${isFocused ? 'bg-brand' : 'bg-transparent'}`}
      />
      <Icon name={icon} size={20} color={isFocused ? colors.brand : colors['ink-muted']} />
      {/* flex-1: the label starts next to the icon whatever style the router hands the row. */}
      <Text
        numberOfLines={1}
        className={`flex-1 text-left text-[15px] ${isFocused ? 'font-body-bold text-brand' : 'font-body-medium text-ink-muted'}`}
      >
        {label}
      </Text>
      {soon ? (
        <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
          Bientôt
        </Text>
      ) : null}
      {badge > 0 ? (
        <View className="ml-auto">
          <CountBadge count={badge} />
        </View>
      ) : null}
      {news ? (
        <View className="ml-auto">
          <NewBadge />
        </View>
      ) : null}
    </Pressable>
  );
}
