import type { Target } from '@/shared/links';

import type { IconName } from './Icon';

/**
 * The pieces of news (#392): one list, worked out once for the whole app, that "Du nouveau !"
 * shows whole on the home page and each main page shows its own share of, under its title. Both
 * read the same rows, so they always agree.
 */

/** The main pages that show their own news. */
export type NewsPage = 'matches' | 'rate' | 'pack' | 'teams' | 'friends';

/** One thing new or to do, and where it is dealt with. */
export type NewsItem = {
  key: string;
  icon: IconName;
  label: string;
  detail: string;
  /** The count on the row; 0 shows none. */
  badge: number;
  /** The page and the place on it (`focus`) the row opens (#393). */
  target: Target;
  /** The pages whose panel shows the row, e.g. a challenge on "Mes matchs" and "Mes équipes". */
  pages: readonly NewsPage[];
  /**
   * #394: what "Marquer comme fait" sends, e.g. `rate:<match id>`, or `seen:card` for news that is
   * marked seen where it already was; none for an answer, which keeps its own buttons.
   */
  done?: string;
};

/** The rows of one or several pages, in the order of the whole list. */
export function newsOf(items: readonly NewsItem[], pages: readonly NewsPage[]): NewsItem[] {
  return items.filter((item) => item.pages.some((page) => pages.includes(page)));
}

/**
 * #394: what the tab of these pages counts, as their panels show it: a row's count, or 1. A row
 * marked done is no longer in the list, so it leaves the count too.
 */
export function newsCount(items: readonly NewsItem[], pages: readonly NewsPage[]): number {
  return newsOf(items, pages).reduce((sum, item) => sum + Math.max(item.badge, 1), 0);
}
