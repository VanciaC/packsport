import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { PanResponder, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { FriendsContent, useFriends } from '@/features/friend';
import { TeamsContent, useTeamInvitations } from '@/features/team';
import { Screen, Segmented, Title } from '@/shared/ui';

import {
  isHorizontalSwipe,
  socialTab,
  segmentLabel,
  swipedTab,
  type SocialTab,
} from '../model/social';

/**
 * "Social" on a phone (#233): the player's teams and friends in one tab, as two segments that a
 * swipe also switches. The segment is in the URL, so "Du nouveau !" opens the right one. On a
 * wide window the sidebar keeps "Mes équipes" and "Mes amis" apart.
 */
export function SocialScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = socialTab(params.tab);
  const friendRequests = useFriends().data?.incoming?.length ?? 0;
  const teamInvitations = useTeamInvitations().data?.length ?? 0;

  const show = (next: SocialTab) => {
    if (next !== tab) router.setParams({ tab: next });
  };
  // Made again when the segment changes, so it reads the current one.
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, { dx, dy }) => isHorizontalSwipe(dx, dy),
        onPanResponderRelease: (_event, { dx }) => {
          const next = swipedTab(tab, dx);
          if (next !== tab) router.setParams({ tab: next });
        },
      }),
    [tab],
  );

  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Title subtitle="Tes équipes et tes amis">Social</Title>
        </View>
        <MyAvatarLink />
      </View>
      <Segmented
        label="Afficher"
        options={[
          {
            value: 'equipes',
            label: segmentLabel('Équipes', teamInvitations),
            dot: teamInvitations > 0,
          },
          { value: 'amis', label: segmentLabel('Amis', friendRequests), dot: friendRequests > 0 },
        ]}
        value={tab}
        onChange={show}
      />
      <View {...swipe.panHandlers} className="gap-5">
        {tab === 'equipes' ? <TeamsContent /> : <FriendsContent />}
      </View>
    </Screen>
  );
}
