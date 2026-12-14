import { router } from 'expo-router';

import { DEFAULT_SPORT } from '@/shared/config';
import { PageTabs } from '@/shared/ui';

import { useMyBadges } from '../api/useBadges';
import { newBadges } from '../model/badges';

export type PackSection = 'card' | 'history' | 'badges';

/**
 * The three sections of "Mon Pack" (#56): my card, the history of my cards and my badges, as tabs
 * under the title, the same on a phone and on a wide window. "Badges" counts the new ones.
 * Lives with the badges because the card's screens already know this feature, not the other way
 * round.
 */
export function PackTabs({
  current,
  cardNews = false,
  historyPeriod,
}: {
  current: PackSection;
  /** A new card or new ratings wait on "Ma carte". */
  cardNews?: boolean;
  /** The period the history opens on, the card's own when coming from it. */
  historyPeriod?: string;
}) {
  const badges = useMyBadges(DEFAULT_SPORT).data;
  const fresh = badges ? newBadges(badges).length : 0;
  return (
    <PageTabs
      label="Mon Pack"
      value={current}
      tabs={[
        { value: 'card', label: 'Ma carte', dot: cardNews && current !== 'card' },
        { value: 'history', label: 'Historique' },
        { value: 'badges', label: 'Badges', count: current === 'badges' ? 0 : fresh },
      ]}
      onChange={(section) => {
        if (section === 'card') router.navigate('/card');
        else if (section === 'history')
          router.navigate(
            historyPeriod
              ? { pathname: '/card-history', params: { period: historyPeriod } }
              : '/card-history',
          );
        else router.navigate('/badges');
      }}
    />
  );
}
