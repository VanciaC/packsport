import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { MyAvatarLink, useMe, useResendConfirmation } from '@/features/account';
import { useFriends } from '@/features/friend';
import { badgeNews, useMyBadges } from '@/features/badge';
import { rewardNews, useCardRewards } from '@/features/cosmetic';
import {
  useMatchFollowUps,
  useMatchInvitations,
  useOpponentRequests,
  useScoreContests,
} from '@/features/match';
import {
  CardPreview,
  ProgressPanel,
  useCardNewsLabel,
  useLeftToRateByMatch,
} from '@/features/rating';
import { useChallenges, useTeamInvitations } from '@/features/team';
import { DEFAULT_SPORT } from '@/shared/config';
import type { Target } from '@/shared/links';
import { useTheme } from '@/shared/theme';
import {
  Button,
  Columns,
  CountBadge,
  focusParams,
  Icon,
  Logo,
  Notice,
  PageHeader,
  Panel,
  Screen,
  Title,
  type IconName,
  useWideLayout,
} from '@/shared/ui';

import { homeNews, type NewsInput } from '../model/news';

/**
 * Home of a logged-in player, after the "Accueil" mock-up: the greeting, the email reminder,
 * the player card in short and "Du nouveau !" (#221): only what is new or waiting (ratings, a
 * new card, challenges, invitations, friend requests), each row opening the page where it is
 * answered, or "Rien à signaler". On a wide window (#146) the card and
 * the shortcuts sit in the two columns every page shares; the logout is in the sidebar and in
 * "Réglages". Under them, the progress match after match (US-31). The mock-up's next match
 * and badge blocks come with their stories (#39, #56).
 */
export function HomeScreen() {
  const me = useMe();
  const resend = useResendConfirmation();
  // #183: the texts agree with the teammates waiting, "joueuses" when they are all women.
  const toRate = useLeftToRateByMatch(true);
  const wide = useWideLayout();
  const friendLists = useFriends().data;
  const friendRequests = ids((friendLists?.incoming ?? []).map((friend) => friend.playerId));
  // #357: who accepted my requests, until the friends page is opened.
  const acceptedFriends = (friendLists?.newlyAccepted ?? []).map(
    (friend) => friend.displayName ?? 'Un joueur',
  );
  const cardNews = useCardNewsLabel(DEFAULT_SPORT);
  const myBadges = useMyBadges(DEFAULT_SPORT).data;
  const cardRewards = useCardRewards(DEFAULT_SPORT).data?.rewards;
  // #393: which ones, so each row opens its own.
  const matchInvitations = ids(
    (useMatchInvitations().data ?? []).map((invitation) => invitation.matchId),
  );
  const challengesReceived = ids(
    (useChallenges().data?.received ?? []).map((challenge) => challenge.id),
  );
  const opponentRequests = (useOpponentRequests().data ?? []).map((request) => request.match.id);
  const scoreContests = (useScoreContests().data ?? []).map(({ matchId, playedAt }) => ({
    id: matchId,
    playedAt,
  }));
  const followUps = useMatchFollowUps().data;
  const teamInvitations = ids(
    (useTeamInvitations().data ?? []).map((invitation) => invitation.teamId),
  );
  const news = homeNews({
    toRate,
    mySex: me.data?.sex,
    cardNews: cardNews as NewsInput['cardNews'],
    badgeNews: myBadges ? badgeNews(myBadges) : null,
    rewardNews: cardRewards ? rewardNews(cardRewards) : null,
    matchInvitations,
    challengesReceived,
    opponentRequests,
    scoreContests,
    scoresToConfirm: followUps?.scoresToConfirm,
    statsToEnter: followUps?.statsToEnter,
    declarationsToAnswer: followUps?.declarationsToAnswer,
    statsAsked: followUps?.statsAsked,
    statsCorrected: followUps?.statsCorrected,
    addedToMatches: followUps?.added,
    teamInvitations,
    friendRequests,
    acceptedFriends,
  });
  const name = me.data?.displayName ?? '';
  const greeting = <Title subtitle={me.data?.handle}>Salut {name || '…'}</Title>;

  return (
    <Screen insideTabs>
      {wide ? (
        greeting
      ) : (
        <>
          <PageHeader action={<MyAvatarLink />}>
            <Logo />
          </PageHeader>
          {greeting}
        </>
      )}

      {me.data && !me.data.emailVerified ? (
        <Notice
          tone="info"
          message={
            resend.data
              ? `Email envoyé à ${me.data.email}. Clique sur le lien pour confirmer.`
              : `Confirme ton email (${me.data.email}) avec le lien reçu à l’inscription.`
          }
          action={
            resend.data ? undefined : (
              <Button
                label="Renvoyer l’email"
                variant="secondary"
                size="sm"
                loading={resend.isPending}
                onPress={() => resend.mutate()}
              />
            )
          }
        />
      ) : null}

      <Columns>
        {/* The overall rating opens the card (#221). */}
        <CardPreview playerId={me.data?.playerId} sportCode={DEFAULT_SPORT} href="/card" />
        <Panel title="Du nouveau !">
          {news.length === 0 ? (
            <Text className="font-body text-sm text-ink-muted">
              Rien à signaler : tout est à jour.
            </Text>
          ) : (
            news.map(({ key, ...item }) => <Shortcut key={key} {...item} />)
          )}
        </Panel>
      </Columns>

      {/* US-31: the overall rating, or one category, match after match. */}
      <ProgressPanel sportCode={DEFAULT_SPORT} historyHref="/card?section=history" />
    </Screen>
  );
}

/** The ids the API sent: one missing could open no row. */
function ids(list: readonly (string | undefined)[]): string[] {
  return list.filter((id): id is string => !!id);
}

/** One row of "Du nouveau !": an icon, what is new, a line about it, and a chevron. */
function Shortcut({
  icon,
  label,
  detail,
  badge = 0,
  target,
}: {
  icon: IconName;
  label: string;
  detail: string;
  badge?: number;
  /** The page and the place on it (#393). */
  target: Target;
}) {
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
