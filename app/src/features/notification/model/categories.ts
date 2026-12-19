import type { IconName } from '@/shared/ui';

/** The push categories of the API (#380), in the order of "Du nouveau !" on the home page. */
export const PUSH_CATEGORIES = [
  'MATCHES',
  'RATINGS',
  'FRIENDS_AND_TEAMS',
  'CARD_AND_BADGES',
] as const;

export type PushCategory = (typeof PUSH_CATEGORIES)[number];

export const CATEGORY_LOOK: Record<
  PushCategory,
  { label: string; detail: string; icon: IconName }
> = {
  MATCHES: {
    label: 'Matchs',
    detail: 'Invitations, défis, scores et stats à confirmer',
    icon: 'calendar',
  },
  RATINGS: {
    label: 'Notes',
    detail: 'Coéquipiers à noter, fin du vote qui approche',
    icon: 'star',
  },
  FRIENDS_AND_TEAMS: {
    label: 'Amis et équipes',
    detail: 'Demandes d’ami, invitations dans une équipe',
    icon: 'team',
  },
  CARD_AND_BADGES: {
    label: 'Carte et badges',
    detail: 'Nouvelle carte, badges et récompenses débloqués',
    icon: 'card',
  },
};

/** Every category with a value, all on (the API's default) for any the answer leaves out. */
export function withDefaults(
  categories: Partial<Record<string, boolean>> | undefined,
): Record<PushCategory, boolean> {
  return Object.fromEntries(
    PUSH_CATEGORIES.map((category) => [category, categories?.[category] ?? true]),
  ) as Record<PushCategory, boolean>;
}
