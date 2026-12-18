import { useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Button, Icon, useErrorToast } from '@/shared/ui';

import type { MyMatch } from '../api/useMyMatches';
import { useAnswerScore, useScoreContests } from '../api/useScoreContests';
import { matchWhen, sideLabel, totals } from '../model/matchDisplay';
import { goalsText } from '../model/scoreContest';
import { ScoreContestCard } from './ScoreContests';
import { ScoreProposal } from './ScoreProposal';

/**
 * #297, under the scoreboard of a match against a team of the app: the button to contest the
 * score for that team's captain and managers; once contested, the answer to give, or who the
 * match waits for. #349: while that team must answer the score, "Score correct" or "Contester"
 * for them, and the wait for the others. Nothing otherwise.
 */
export function ScoreContestNote({ match }: { match: MyMatch }) {
  const { colors } = useTheme();
  const [contesting, setContesting] = useState(false);
  const answer = useAnswerScore(match.id ?? '');
  const setError = useErrorToast();
  const toAnswer = useScoreContests().data?.find((contest) => contest.matchId === match.id);
  const names = { a: sideLabel(match.sideA?.name, 'A'), b: sideLabel(match.sideB?.name, 'B') };
  const contest = match.scoreContest;

  if (toAnswer) return <ScoreContestCard contest={toAnswer} linked={false} />;
  if (contest) {
    const proposed = totals(contest.proposed);
    const waitsFor = contest.answerSide === 'A' ? names.a : names.b;
    return (
      <View className="flex-row gap-2.5 rounded-xl border border-dashed border-brand px-3 py-2.5">
        <Icon name="clock" size={18} color={colors.brand} />
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-body-bold text-sm text-ink">
            Score contesté
            {proposed ? ` : ${goalsText(proposed, match.mySide ?? 'A')} proposé` : ''}
          </Text>
          <Text className="font-body text-xs leading-4 text-ink-muted">
            {`En attente de la réponse de ${waitsFor}. Les notes s’ouvriront après l’accord des deux équipes ; sans accord avant ${matchWhen(contest.answerBy)}, le match est supprimé.`}
          </Text>
        </View>
      </View>
    );
  }
  const recorded = totals(match.score);
  if (!match.canContestScore || !recorded) {
    // #349: the other side sees who the score waits for, and until when.
    if (!match.scoreAnswerBy || !recorded) return null;
    return (
      <View className="flex-row gap-2.5 rounded-xl border border-dashed border-line px-3 py-2.5">
        <Icon name="clock" size={18} color={colors['ink-muted']} />
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-body-bold text-sm text-ink">
            En attente de la réponse de {names.b}
          </Text>
          <Text className="font-body text-xs leading-4 text-ink-muted">
            {`${names.b} confirme le score ou le conteste avant ${matchWhen(match.scoreAnswerBy)} ; sans réponse, il est retenu. Le match se valide après.`}
          </Text>
        </View>
      </View>
    );
  }
  const confirm = async () => {
    setError(
      await answer
        .mutateAsync({ kind: 'confirm' })
        .catch(() => 'Pas de connexion au serveur. Réessaie.'),
    );
  };
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line px-3 py-2.5">
      <Text className="min-w-[200px] flex-1 font-body text-xs leading-4 text-ink-muted">
        {match.canConfirmScore && match.scoreAnswerBy
          ? `Ce score est le bon ? Réponds au nom de ${names.b} avant ${matchWhen(match.scoreAnswerBy)} : sans réponse, il est retenu.`
          : `Ce score n’est pas le bon ? Donne le vrai au nom de ${names.b}, avant la validation du match.`}
      </Text>
      <View className="flex-row gap-2">
        {match.canConfirmScore ? (
          <Button
            label="Score correct"
            icon="check"
            size="sm"
            loading={answer.isPending}
            onPress={() => void confirm()}
          />
        ) : null}
        <Button
          label={match.canConfirmScore ? 'Contester' : 'Contester le score'}
          variant="secondary"
          size="sm"
          onPress={() => setContesting(true)}
        />
      </View>
      {contesting ? (
        <ScoreProposal
          matchId={match.id ?? ''}
          kind="contest"
          refused={recorded}
          names={names}
          mySide="B"
          onClose={() => setContesting(false)}
        />
      ) : null}
    </View>
  );
}
