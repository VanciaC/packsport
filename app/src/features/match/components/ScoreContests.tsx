import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Button, ConfirmButton, Crest, Panel, RequestCard, useErrorToast } from '@/shared/ui';

import {
  useAnswerScore,
  useScoreContests,
  type ScoreContestToAnswer,
} from '../api/useScoreContests';
import { matchWhen, sideLabel, totals } from '../model/matchDisplay';
import { answerByText } from '../model/opponentRequest';
import { goalsText, type Goals } from '../model/scoreContest';
import { ScoreProposal } from './ScoreProposal';

const NO_GOAL: Goals = { a: 0, b: 0 };

/**
 * #297: the scores I must answer: the opponent team contested the one I recorded, or the creator
 * proposed another to my team. Accepting makes the score final; else I propose mine. Nothing when
 * there are none.
 */
export function ScoreContests() {
  const list = useScoreContests().data ?? [];
  if (list.length === 0) return null;
  return (
    <Panel
      title={list.length > 1 ? 'Scores contestés' : 'Score contesté'}
      hint="Les deux équipes ne sont pas d’accord sur le score. Accepte celui qu’on te propose, ou propose le tien : sans accord à temps, le match est supprimé."
    >
      {list.map((contest) => (
        <ScoreContestCard key={contest.matchId} contest={contest} />
      ))}
    </Panel>
  );
}

/** One contested score to answer; on the match's own page, without a link to it. */
export function ScoreContestCard({
  contest,
  linked = true,
}: {
  contest: ScoreContestToAnswer;
  linked?: boolean;
}) {
  const { matchId, mySide } = contest;
  const answer = useAnswerScore(matchId);
  const setError = useErrorToast();
  const [proposing, setProposing] = useState(false);
  const recorded = totals(contest.recorded) ?? NO_GOAL;
  const proposed = totals(contest.proposed) ?? NO_GOAL;
  const names = { a: sideLabel(contest.sideA.name, 'A'), b: sideLabel(contest.sideB.name, 'B') };
  const sides = [
    { key: 'a', name: names.a, look: contest.sideA },
    { key: 'b', name: names.b, look: contest.sideB },
  ];
  if (mySide === 'B') sides.reverse();

  const accept = async () => {
    setError(
      await answer
        .mutateAsync({ kind: 'accept' })
        .catch(() => 'Pas de connexion au serveur. Réessaie.'),
    );
  };

  const subject = (
    <View className="gap-3">
      {/* On the match's page the scoreboard right above says who, when and where. */}
      {linked ? (
        <View className="gap-1.5">
          {sides.map((side, index) => (
            <View key={side.key} className="flex-row items-center gap-2.5">
              <Crest
                name={side.name}
                uri={apiUrl(side.look.crestUrl)}
                color={side.look.color}
                size={26}
              />
              <Text
                className={`min-w-0 flex-1 font-display-bold text-base uppercase leading-5 ${
                  index === 0 ? 'text-brand' : 'text-ink'
                }`}
              >
                {side.name}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      <View className="flex-row gap-2">
        <ScoreTile label="Enregistré" value={goalsText(recorded, mySide)} />
        <ScoreTile label="Proposé" value={goalsText(proposed, mySide)} highlighted />
      </View>
      <Text className="font-body text-xs leading-4 text-ink-muted">
        {linked
          ? `${matchWhen(contest.playedAt)}${contest.location ? ` · ${contest.location}` : ''} · proposé par `
          : 'Proposé par '}
        {contest.proposedByName ?? 'l’autre équipe'}
      </Text>
    </View>
  );

  return (
    <RequestCard
      tag="Score contesté"
      aside={answerByText(contest.answerBy, matchWhen)}
      decline={
        <Button
          label="Proposer un autre score"
          variant="secondary"
          size="sm"
          disabled={answer.isPending}
          onPress={() => setProposing(true)}
        />
      }
      action={
        <ConfirmButton
          label="Accepter"
          icon="check"
          size="sm"
          loading={answer.isPending}
          title={`Accepter ${goalsText(proposed, mySide)} ?`}
          message="Ce sera le score du match : plus personne ne pourra le changer. Les stats d’une équipe qui ne correspondent plus au score seront effacées, à saisir à nouveau."
          confirmLabel="Accepter ce score"
          onConfirm={accept}
        />
      }
    >
      {linked ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Voir le match ${names.a} contre ${names.b}`}
          onPress={() => router.push({ pathname: '/match', params: { id: matchId } })}
        >
          {subject}
        </Pressable>
      ) : (
        subject
      )}
      {proposing ? (
        <ScoreProposal
          matchId={matchId}
          kind="propose"
          refused={proposed}
          names={names}
          mySide={mySide}
          onClose={() => setProposing(false)}
        />
      ) : null}
    </RequestCard>
  );
}

function ScoreTile({
  label,
  value,
  highlighted = false,
}: {
  label: string;
  value: string;
  highlighted?: boolean;
}) {
  return (
    <View
      className={`min-w-0 flex-1 items-center rounded-xl border px-3 py-2 ${
        highlighted ? 'border-brand bg-brand-soft' : 'border-line bg-surface'
      }`}
    >
      <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
        {label}
      </Text>
      <Text className="font-display text-2xl text-ink">{value}</Text>
    </View>
  );
}
