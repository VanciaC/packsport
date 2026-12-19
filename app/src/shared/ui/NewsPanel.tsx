import { router, type Href } from 'expo-router';
import { createContext, useContext } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { newsOf, type NewsItem, type NewsPage } from './news';
import { Panel } from './Panel';
import { focusParams } from './scrollFocus';
import { CountBadge } from './TabBar';

/**
 * The news of the whole app (#392), given once by the signed-in layout: each page reads its
 * share here instead of fetching it again. Shared knows no feature: the rows come worked out.
 */
export const NewsContext = createContext<readonly NewsItem[]>([]);

/** All the rows, most urgent first. */
export function useNews(): readonly NewsItem[] {
  return useContext(NewsContext);
}

/**
 * A page's own news, under its title (#392): "Du nouveau !" with only the rows of `pages`, each
 * opening the exact place where it is dealt with. Nothing new: no panel.
 */
export function NewsPanel({ pages }: { pages: readonly NewsPage[] }) {
  const items = newsOf(useNews(), pages);
  if (items.length === 0) return null;
  return (
    <Panel title="Du nouveau !" dense>
      <NewsRows items={items} />
    </Panel>
  );
}

/** The rows of a panel, one under the other. */
export function NewsRows({ items }: { items: readonly NewsItem[] }) {
  return (
    <View className="gap-3">
      {items.map((item) => (
        <NewsRow key={item.key} item={item} />
      ))}
    </View>
  );
}

/** One row: an icon, what is new, a line about it, its count and a chevron. */
function NewsRow({ item: { icon, label, detail, badge, target } }: { item: NewsItem }) {
  const { focus, ...params } = target.params ?? {};
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}. ${detail}`}
      // At the place it is about, or the top: the tabs keep their scroll (#232).
      onPress={() =>
        router.push({
          pathname: target.pathname,
          params: { ...params, ...focusParams(focus) },
        } as Href)
      }
      className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-3 active:border-brand active:bg-raised"
    >
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-raised">
        <Icon name={icon} color={colors.brand} size={20} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-display-bold text-lg uppercase leading-5 text-ink">{label}</Text>
        <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
          {detail}
        </Text>
      </View>
      {badge > 0 ? <CountBadge count={badge} /> : null}
      <Icon name="chevron-right" color={colors['ink-muted']} size={18} />
    </Pressable>
  );
}
