import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  EqualGrid,
  Notice,
  PageHeader,
  Panel,
  Screen,
  Title,
  useWideLayout,
} from '@/shared/ui';

import { useMarkBadgesSeen, useMyBadges } from '../api/useBadges';
import { BadgeTile } from '../components/BadgeTile';
import { byFamily, FAMILY_LABELS, newBadges } from '../model/badges';

/** What each family rewards, under its title. */
const FAMILY_HINTS = {
  PROGRESSION: 'Ta note monte : le plus beau des badges',
  REGULARITY: 'Être là, match après match',
  PERFORMANCE: 'Buts, passes, victoires',
  RECOGNITION: 'Ce que les autres disent de toi',
  COLLECTIVE: 'Pour l’équipe',
  SECRET: 'À découvrir en jouant',
} as const;

/**
 * "Mes badges" (US-35, #56): every badge of the catalogue by family, progression first (spec §5),
 * each with its level and what the next one takes. The ones unlocked since my last visit say
 * "Nouveau" for the whole visit; they stop being news when I leave the page.
 */
export function BadgesScreen() {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const badges = useMyBadges(DEFAULT_SPORT);
  const { mutate: markSeen } = useMarkBadgesSeen(DEFAULT_SPORT);
  const list = badges.data;
  const anyNew = list ? newBadges(list).length > 0 : false;

  // They stay "Nouveau" for the whole visit, and stop being news once I leave the page.
  useFocusEffect(
    useCallback(() => {
      if (!anyNew) return undefined;
      return () => markSeen();
    }, [anyNew, markSeen]),
  );

  const header = (
    <PageHeader leading={<BackButton fallback="/card" />} action={<MyAvatarLink />}>
      <Title
        subtitle={
          list
            ? `${list.filter((badge) => badge.level > 0).length} débloqués sur ${list.length}`
            : undefined
        }
      >
        Mes badges
      </Title>
    </PageHeader>
  );

  if (!list) {
    return (
      <Screen insideTabs>
        {header}
        {badges.isError ? (
          <Notice tone="error" message="Tes badges n’ont pas pu être chargés. Réessaie." />
        ) : (
          <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
        )}
      </Screen>
    );
  }

  return (
    <Screen insideTabs>
      {header}
      <Text className="font-body text-sm leading-5 text-ink-muted">
        Ils se débloquent tout seuls à chaque match validé. Certains donnent un atout à afficher sur
        ta carte.
      </Text>
      <View className="gap-5">
        {byFamily(list).map(({ family, badges: inFamily }) => (
          <Panel key={family} title={FAMILY_LABELS[family]} hint={FAMILY_HINTS[family]}>
            <EqualGrid columns={wide ? 2 : 1}>
              {inFamily.map((badge, index) => (
                <BadgeTile
                  key={badge.code ?? `${family}-${index}`}
                  badge={badge}
                  fresh={badge.isNew}
                />
              ))}
            </EqualGrid>
          </Panel>
        ))}
      </View>
    </Screen>
  );
}
