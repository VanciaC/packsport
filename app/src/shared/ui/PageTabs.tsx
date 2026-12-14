import { Pressable, Text, View } from 'react-native';

import { CountBadge } from './TabBar';

/**
 * One tab: `dot` for news behind it (a new card), `count` for how many new things (badges).
 */
export type PageTab<T extends string> = { value: T; label: string; dot?: boolean; count?: number };

/**
 * The sections of one page, as tabs under its title (#56: "Ma carte · Historique · Badges" in
 * "Mon Pack"). The same on a phone and on a wide window, so a player finds them in the same
 * place. The open one is in ink with the yellow bar of the app under it, the others muted.
 * Unlike `Segmented`, which picks a value inside a page, each tab here leads to its own page.
 */
export function PageTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: readonly PageTab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What the tabs are, read before them, e.g. "Mon Pack". */
  label: string;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      className="flex-row border-b border-line"
    >
      {tabs.map((tab) => {
        const selected = tab.value === value;
        const news = tab.count ? `, ${tab.count} nouveaux` : tab.dot ? ', nouveau' : '';
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityLabel={`${tab.label}${news}`}
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) onChange(tab.value);
            }}
            className="min-h-11 flex-1 items-center justify-end active:bg-raised"
          >
            <View className="flex-row items-center gap-1.5 pb-2.5 pt-2">
              <Text
                numberOfLines={1}
                className={`font-display-bold text-lg uppercase leading-6 ${
                  selected ? 'text-ink' : 'text-ink-muted'
                }`}
              >
                {tab.label}
              </Text>
              {tab.count ? (
                <CountBadge count={tab.count} />
              ) : tab.dot ? (
                <View className="h-2 w-2 rounded-full bg-danger" />
              ) : null}
            </View>
            <View
              className={`h-[3px] w-full rounded-t-full ${selected ? 'bg-brand' : 'bg-transparent'}`}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
