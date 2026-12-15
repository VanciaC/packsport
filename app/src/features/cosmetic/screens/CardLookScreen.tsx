import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useMe } from '@/features/account';
import { badgeTitles, useMyBadges } from '@/features/badge';
import { usePlayerCard } from '@/features/rating';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { BackButton, Notice, Screen, useWideLayout } from '@/shared/ui';

import { useCardRewards, useMarkCardRewardsSeen } from '../api/useCardRewards';
import { CardEditor } from '../components/CardEditor';
import type { TitleChoice } from '../components/OptionsPane';

/**
 * "Compose ta carte" (US-62, US-66): the pieces of my card, unlocked by badges, and its title.
 * The new ones are marked until I leave the page. What it shows and does is `CardEditor`'s; here,
 * what it needs is read.
 */
export function CardLookScreen() {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const me = useMe();
  const card = usePlayerCard(me.data?.playerId, DEFAULT_SPORT);
  const mine = useCardRewards(DEFAULT_SPORT);
  const badges = useMyBadges(DEFAULT_SPORT);
  const sport = useSport(DEFAULT_SPORT);
  const { mutate: markSeen } = useMarkCardRewardsSeen(DEFAULT_SPORT);
  const anyNew = mine.data?.rewards.some((reward) => reward.isNew) ?? false;

  useFocusEffect(
    useCallback(() => {
      if (!anyNew) return undefined;
      return () => markSeen();
    }, [anyNew, markSeen]),
  );

  const titles = useMemo((): TitleChoice[] => {
    const all = badges.data ?? [];
    return [
      ...badgeTitles(all).map(({ code, ...title }) => ({
        ...title,
        badge: all.find((badge) => badge.code === code) ?? null,
      })),
      ...(sport.data?.atouts ?? []).flatMap(({ code, title, starter }) =>
        code && title && starter
          ? [{ value: code, title, tier: null, family: null, badge: null }]
          : [],
      ),
    ];
  }, [badges.data, sport.data]);

  if (mine.isError || card.isError || badges.isError || sport.isError || me.isError) {
    return (
      <Screen insideTabs>
        <BackButton fallback="/card" />
        <Notice tone="error" message="Ta carte n’a pas pu être chargée. Réessaie." />
      </Screen>
    );
  }
  if (!mine.data || !card.data || !badges.data || !sport.data || !me.data) {
    return (
      <Screen insideTabs fill>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
        </View>
      </Screen>
    );
  }
  const worn = me.data.showAtout === false ? undefined : me.data.atouts?.[DEFAULT_SPORT];
  const title = titles.find((choice) => choice.value === worn);
  return (
    <Screen insideTabs fill>
      <CardEditor
        card={card.data}
        start={{
          look: mine.data.look,
          title: title
            ? { value: title.value, title: title.title, tier: title.tier, family: title.family }
            : null,
        }}
        rewards={mine.data.rewards}
        titles={titles}
        wide={wide}
      />
    </Screen>
  );
}
