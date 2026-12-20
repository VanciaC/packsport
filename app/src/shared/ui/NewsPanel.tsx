import { router, type Href } from 'expo-router';
import { createContext, useContext } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { newsOf, type NewsItem, type NewsPage } from './news';
import { Panel } from './Panel';
import { focusParams } from './scrollFocus';
import { CountBadge } from './TabBar';

/** The news of the whole app and, for a row that can wait, "Marquer comme fait" (#394). */
export type News = {
  items: readonly NewsItem[];
  markDone?: (item: NewsItem) => void;
};

/**
 * The news of the whole app (#392), given once by the signed-in layout: each page reads its
 * share here instead of fetching it again. Shared knows no feature: the rows come worked out.
 */
export const NewsContext = createContext<News>({ items: [] });

/** All the rows, most urgent first. */
export function useNews(): readonly NewsItem[] {
  return useContext(NewsContext).items;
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
  const { markDone } = useContext(NewsContext);
  return (
    <View className="gap-3">
      {items.map((item) => (
        <NewsRow
          key={item.key}
          item={item}
          onDone={item.done && markDone ? () => markDone(item) : undefined}
        />
      ))}
    </View>
  );
}

/**
 * One row: an icon, what is new, a line about it, its count and a chevron. #394: beside it, a
 * tick for "Marquer comme fait" when it can wait; a button of its own, never inside the link.
 */
function NewsRow({ item, onDone }: { item: NewsItem; onDone?: () => void }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-stretch gap-2">
      <View className="min-w-0 flex-1">
        <NewsLink item={item} />
      </View>
      {onDone ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Marquer comme fait : ${item.label}`}
          onPress={onDone}
          hitSlop={4}
          className="w-11 items-center justify-center rounded-xl border border-line bg-canvas active:border-brand active:bg-raised"
        >
          <Icon name="check" color={colors['ink-muted']} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

function NewsLink({ item: { icon, label, detail, badge, target } }: { item: NewsItem }) {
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
