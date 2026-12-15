import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { PackCard, usePlayerCard } from '@/features/rating';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  Notice,
  PageHeader,
  Screen,
  Segmented,
  Title,
  useToast,
  useWideLayout,
} from '@/shared/ui';

import { useCardRewards, useChangeCardLook, useMarkCardRewardsSeen } from '../api/useCardRewards';
import { RewardTile } from '../components/RewardTile';
import { kindOptions, wearing, type RewardKind } from '../model/cardRewards';

/**
 * "Personnaliser ma carte" (US-62, #300): a background, a frame and a colour, unlocked by badges.
 * One kind at a time; a tap puts the piece on the card and saves it. The card shows the result at
 * once: under the choices on a phone, where they scroll sideways, on their left on a wide window.
 * The new ones say "Nouveau" until I leave the page.
 */
export function CardLookScreen() {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const toast = useToast();
  const me = useMe();
  const card = usePlayerCard(me.data?.playerId, DEFAULT_SPORT);
  const mine = useCardRewards(DEFAULT_SPORT);
  const change = useChangeCardLook(DEFAULT_SPORT);
  const { mutate: markSeen } = useMarkCardRewardsSeen(DEFAULT_SPORT);
  const [kind, setKind] = useState<RewardKind>('BACKGROUND');
  const anyNew = mine.data?.rewards.some((reward) => reward.isNew) ?? false;

  useFocusEffect(
    useCallback(() => {
      if (!anyNew) return undefined;
      return () => markSeen();
    }, [anyNew, markSeen]),
  );

  const header = (
    <PageHeader action={<MyAvatarLink />}>
      <View className="flex-row items-center gap-3">
        <BackButton fallback="/card" />
        <View className="min-w-0 flex-1">
          <Title subtitle="Tes badges débloquent des fonds, des cadres et des couleurs">
            Personnaliser ma carte
          </Title>
        </View>
      </View>
    </PageHeader>
  );

  if (mine.isError || card.isError) {
    return (
      <Screen insideTabs>
        {header}
        <Notice tone="error" message="Tes récompenses n’ont pas pu être chargées. Réessaie." />
      </Screen>
    );
  }
  if (!mine.data || !card.data) {
    return (
      <Screen insideTabs>
        {header}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
      </Screen>
    );
  }

  const { look, rewards } = mine.data;
  const tiles = rewards
    .filter((reward) => reward.kind === kind)
    .map((reward) => (
      <RewardTile
        key={reward.code}
        reward={reward}
        look={look}
        onPick={(picked) =>
          change.mutate(wearing(look, picked), {
            onError: () => toast('Ta carte n’a pas pu être enregistrée. Réessaie.', 'error'),
          })
        }
      />
    ));
  const choices = (
    <View className="gap-4">
      <Segmented
        label="Ce que tu personnalises"
        value={kind}
        onChange={setKind}
        options={kindOptions(rewards)}
      />
      {wide ? (
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-3">
          {tiles}
        </View>
      ) : (
        <ScrollView
          key={kind}
          horizontal
          accessibilityRole="radiogroup"
          showsHorizontalScrollIndicator={false}
          className="-mx-4"
          contentContainerClassName="gap-3 px-4"
        >
          {tiles}
        </ScrollView>
      )}
    </View>
  );
  const preview = <PackCard card={{ ...card.data, look }} />;

  return (
    <Screen insideTabs>
      {header}
      {wide ? (
        <View className="flex-row items-start gap-6">
          <View className="w-[400px]">{preview}</View>
          <View className="min-w-0 flex-1">{choices}</View>
        </View>
      ) : (
        <>
          {choices}
          {preview}
        </>
      )}
    </Screen>
  );
}
