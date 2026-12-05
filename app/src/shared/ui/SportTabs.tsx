import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { usePressScale } from './usePressScale';
import { useWideLayout } from './useWideLayout';

export type SportTab<T extends string> = {
  value: T;
  label: string;
  /** On a phone, where three tabs share the width: "Joueurs" for "Noter les joueurs". */
  short?: string;
  icon: IconName;
  /** A short line under the label, e.g. "4/4 notés". */
  detail?: string;
};

/**
 * Tabs that look like the rest of the app (#45): slanted blocks like the buttons, an icon, the
 * label in condensed capitals and a line under it. The open tab is filled in yellow; the others
 * are outlined. Read as tabs by screen readers. On a phone, the icon sits above a short label and
 * the detail, centred, so three tabs keep a readable name each.
 */
export function SportTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: readonly SportTab<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row gap-2 px-1">
      {tabs.map((tab) => (
        <TabBlock
          key={tab.value}
          tab={tab}
          active={tab.value === value}
          onPress={() => onChange(tab.value)}
        />
      ))}
    </View>
  );
}

function TabBlock<T extends string>({
  tab,
  active,
  onPress,
}: {
  tab: SportTab<T>;
  active: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const press = usePressScale(0.97);
  const wide = useWideLayout();
  if (!wide) {
    return (
      <Animated.View
        style={[
          press.style,
          { flex: 1, transform: [...press.style.transform, { skewX: '-8deg' }] },
        ]}
      >
        <Pressable
          {...press.handlers}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          accessibilityLabel={tab.detail ? `${tab.label}, ${tab.detail}` : tab.label}
          onPress={onPress}
          className={`min-h-16 items-center justify-center rounded-md border-2 px-1 py-1.5 ${
            active ? 'border-brand bg-brand' : 'border-line bg-surface active:border-brand'
          }`}
        >
          <View style={{ transform: [{ skewX: '8deg' }] }} className="items-center gap-0.5">
            <Icon
              name={tab.icon}
              size={20}
              strokeWidth={2.3}
              color={active ? colors['on-brand'] : colors['ink-muted']}
            />
            <Text
              numberOfLines={1}
              className={`font-display-bold text-base uppercase leading-5 ${active ? 'text-on-brand' : 'text-ink'}`}
            >
              {tab.short ?? tab.label}
            </Text>
            {tab.detail ? (
              <Text
                numberOfLines={1}
                className={`font-body-semibold text-[11px] leading-3 ${active ? 'text-on-brand' : 'text-ink-muted'}`}
              >
                {tab.detail}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    );
  }
  return (
    <Animated.View
      style={[press.style, { flex: 1, transform: [...press.style.transform, { skewX: '-8deg' }] }]}
    >
      <Pressable
        {...press.handlers}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={tab.detail ? `${tab.label}, ${tab.detail}` : tab.label}
        onPress={onPress}
        className={`min-h-14 justify-center rounded-md border-2 px-4 py-2 ${
          active ? 'border-brand bg-brand' : 'border-line bg-surface active:border-brand'
        }`}
      >
        <View style={{ transform: [{ skewX: '8deg' }] }} className="flex-row items-center gap-3">
          <Icon
            name={tab.icon}
            size={24}
            strokeWidth={2.3}
            color={active ? colors['on-brand'] : colors['ink-muted']}
          />
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className={`font-display-bold text-lg uppercase tracking-wide ${active ? 'text-on-brand' : 'text-ink'}`}
            >
              {tab.label}
            </Text>
            {tab.detail ? (
              <Text
                numberOfLines={1}
                className={`font-body-semibold text-xs ${active ? 'text-on-brand' : 'text-ink-muted'}`}
              >
                {tab.detail}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
