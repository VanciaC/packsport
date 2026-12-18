import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

import { matchKeys } from './useMyMatches';

type Raw = components['schemas']['ScoreContestToAnswerResponse'];
type Side = components['schemas']['SideResponse'];
type Period = components['schemas']['PeriodScore'];

/** A contested score to answer, with the fields the generated type leaves optional filled. */
export type ScoreContestToAnswer = {
  matchId: string;
  playedAt?: string;
  location?: string | null;
  sideA: Side;
  sideB: Side;
  /** The side I answer for: A as the creator, B as a manager of the opponent team. */
  mySide: 'A' | 'B';
  /** The score recorded, and the one proposed instead. */
  recorded: Period[];
  proposed: Period[];
  answerBy?: string;
  proposedByName?: string | null;
};

const filled = ({ match, proposedByName }: Raw): ScoreContestToAnswer[] => {
  const contest = match?.scoreContest;
  if (!match?.id || !match.sideA || !match.sideB || !contest?.answerSide) return [];
  return [
    {
      matchId: match.id,
      playedAt: match.playedAt,
      location: match.location,
      sideA: match.sideA,
      sideB: match.sideB,
      mySide: contest.answerSide,
      recorded: match.score?.periods ?? [],
      proposed: contest.proposed ?? [],
      answerBy: contest.answerBy,
      proposedByName,
    },
  ];
};

/** #297: the contested scores I must answer, the first to end first. */
export function useScoreContests(enabled = true) {
  return useQuery({
    queryKey: [...matchKeys.all, 'score-contests'] as const,
    enabled,
    queryFn: async () => ((await api.GET('/api/me/score-contests')).data ?? []).flatMap(filled),
  });
}

/**
 * What to do with a score: contest the one recorded, propose another, accept the one proposed,
 * or say the one recorded is right (#349).
 */
export type ScoreAnswer =
  { kind: 'contest' | 'propose'; a: number; b: number } | { kind: 'accept' } | { kind: 'confirm' };

/** Sends it. Resolves with an error message, or null. An agreed score changes the teams' records too. */
export function useAnswerScore(matchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (answer: ScoreAnswer) => {
      const path = { params: { path: { matchId } } };
      const { response } =
        answer.kind === 'accept'
          ? await api.POST('/api/matches/{matchId}/score-contest/accept', path)
          : answer.kind === 'confirm'
            ? await api.POST('/api/matches/{matchId}/score-confirmation', path)
            : await api.POST(
                answer.kind === 'contest'
                  ? '/api/matches/{matchId}/score-contest'
                  : '/api/matches/{matchId}/score-contest/proposal',
                { ...path, body: { periods: [{ sideA: answer.a, sideB: answer.b }] } },
              );
      if (response.ok) return null;
      if (response.status === 404) return 'Ce match n’existe plus.';
      if (response.status === 409) return 'Ce match est validé : son score ne change plus.';
      if (response.status === 403) return 'Tu ne peux pas répondre pour cette équipe.';
      if (response.status === 400) return 'Le score a changé entre-temps : recharge la page.';
      return 'Ta réponse n’a pas pu être envoyée. Réessaie.';
    },
    onSettled: () => queryClient.invalidateQueries(),
  });
}
