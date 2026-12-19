import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { PanResponder, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { FriendRequests, FriendsContent, useFriends } from '@/features/friend';
import {
  InviteFriendToTeam,
  TeamInvitationsAnchor,
  TeamsContent,
  useTeamInvitations,
} from '@/features/team';
import {
  BackButton,
  NewsPanel,
  PageHeader,
  Screen,
  SectionTitle,
  Segmented,
  Title,
} from '@/shared/ui';

import { useFriendRings } from '../api/useFriendRings';
import { isHorizontalSwipe, socialTab, swipedTab, type SocialTab } from '../model/social';

/**
 * "Social" (#233): the player's teams and friends. On top, "À traiter": the team invitations and
 * the friend requests waiting for an answer, whatever the side shown, where the badge leads.
 * Then two segments, that a swipe also switches, the segment in the URL so a link opens the
 * right one. A phone only: a wide window has "Mes équipes" and "Mes amis" apart. A friend's row offers to invite
 * them into a team the player runs.
 */
export function SocialScreen() {
  // `back`: opened from another page (inviting into a match, #262), which "Retour" goes back to.
  const params = useLocalSearchParams<{ tab?: string; back?: string }>();
  const tab = socialTab(params.tab);
  const ringOf = useFriendRings();
  const waiting =
    (useFriends().data?.incoming?.length ?? 0) + (useTeamInvitations().data?.length ?? 0);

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

  const teams = <TeamsContent invitations={false} />;
  const friends = (
    <FriendsContent
      ringOf={ringOf}
      requests={false}
      friendAction={(friend, done) => (
        <InviteFriendToTeam friend={friend} onDone={done} size={done ? 'sm' : 'xs'} />
      )}
    />
  );

  return (
    <Screen insideTabs>
      <PageHeader leading={params.back ? <BackButton /> : undefined} action={<MyAvatarLink />}>
        <Title subtitle="Tes équipes et tes amis">Social</Title>
      </PageHeader>
      {/* #392: the news of both pages it gathers. */}
      <NewsPanel pages={['teams', 'friends']} />

      {waiting > 0 ? (
        <View className="gap-3">
          <SectionTitle>{`À traiter (${waiting})`}</SectionTitle>
          <TeamInvitationsAnchor />
          <FriendRequests />
        </View>
      ) : null}

      <Segmented
        label="Afficher"
        options={[
          { value: 'equipes', label: 'Équipes' },
          { value: 'amis', label: 'Amis' },
        ]}
        value={tab}
        onChange={show}
      />
      <View {...swipe.panHandlers} className="gap-5">
        {tab === 'equipes' ? teams : friends}
      </View>
    </Screen>
  );
}
