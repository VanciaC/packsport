import type { ReactNode } from 'react';

import { useMe } from '@/features/account';
import { badgeNews, useMarkBadgesSeen, useMyBadges } from '@/features/badge';
import { rewardNews, useCardRewards, useMarkCardRewardsSeen } from '@/features/cosmetic';
import { useFriends, useMarkAcceptancesSeen } from '@/features/friend';
import {
  useMatchFollowUps,
  useMatchInvitations,
  useOpponentRequests,
  useScoreContests,
  useSeeMatchNews,
} from '@/features/match';
import { useMarkNewsDone, useNewsDone } from '@/features/notification';
import { useCardNewsLabel, useLeftToRateByMatch, useMarkCardSeen } from '@/features/rating';
import { useChallenges, useTeamInvitations } from '@/features/team';
import { DEFAULT_SPORT } from '@/shared/config';
import { NewsContext, type News, type NewsItem } from '@/shared/ui';

import { doneAction } from '../model/doneAction';
import { homeNews, type NewsInput } from '../model/news';

/**
 * Works out the news once for every page (#392): the signed-in layout wraps the tabs with it,
 * "Du nouveau !" on the home page shows all of it, and each main page its own rows. The queries
 * are the ones the tab bar's counts already read, so they cost no extra request. The tab bar
 * counts from it too (#394), so a row marked done leaves the panels and the counts together.
 */
export function NewsProvider({ children }: { children: ReactNode }) {
  const news: News = { items: useAllNews(), markDone: useMarkDone() };
  return <NewsContext.Provider value={news}>{children}</NewsContext.Provider>;
}

/** #394: "Marquer comme fait", by what the row's key says. */
function useMarkDone(): (item: NewsItem) => void {
  const key = useMarkNewsDone();
  const card = useMarkCardSeen(DEFAULT_SPORT);
  const badges = useMarkBadgesSeen(DEFAULT_SPORT);
  const rewards = useMarkCardRewardsSeen(DEFAULT_SPORT);
  const accepted = useMarkAcceptancesSeen();
  const match = useSeeMatchNews();
  return (item) => {
    if (!item.done) return;
    const action = doneAction(item.done);
    switch (action.kind) {
      case 'key':
        return key.mutate(action.key);
      case 'card':
        return card.mutate();
      case 'badges':
        return badges.mutate();
      case 'rewards':
        return rewards.mutate();
      case 'friends-accepted':
        return accepted.mutate();
      case 'match':
        return match.mutate({ matchId: action.matchId, what: action.what });
    }
  };
}

function useAllNews() {
  const me = useMe();
  // #183: the texts agree with the teammates waiting, "joueuses" when they are all women.
  const toRate = useLeftToRateByMatch(true);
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
  const done = useNewsDone();
  const teamInvitations = ids(
    (useTeamInvitations().data ?? []).map((invitation) => invitation.teamId),
  );
  return homeNews({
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
    done,
  });
}

/** The ids the API sent: one missing could open no row. */
function ids(list: readonly (string | undefined)[]): string[] {
  return list.filter((id): id is string => !!id);
}
