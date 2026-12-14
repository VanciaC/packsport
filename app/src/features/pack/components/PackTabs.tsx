import { DEFAULT_SPORT } from '@/shared/config';
import { PageTabs } from '@/shared/ui';
import { newBadges, useMyBadges } from '@/features/badge';
import { hasNews, useCardNews } from '@/features/rating';

import type { PackSection } from '../model/packSection';

/**
 * The three sections of "Mon Pack" (#56): my card, the history of my cards and my badges, as tabs
 * under the title, the same on a phone and on a wide window. "Ma carte" gets a dot when a new card
 * or new ratings wait; "Badges" counts the new ones.
 */
export function PackTabs({
  value,
  onChange,
}: {
  value: PackSection;
  onChange: (section: PackSection) => void;
}) {
  const badges = useMyBadges(DEFAULT_SPORT).data;
  const fresh = badges ? newBadges(badges).length : 0;
  const cardNews = hasNews(useCardNews(DEFAULT_SPORT).data);
  return (
    <PageTabs
      label="Mon Pack"
      value={value}
      tabs={[
        { value: 'card', label: 'Ma carte', dot: cardNews && value !== 'card' },
        { value: 'history', label: 'Historique' },
        { value: 'badges', label: 'Badges', count: value === 'badges' ? 0 : fresh },
      ]}
      onChange={onChange}
    />
  );
}
