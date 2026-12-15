import { useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Button, Icon } from '@/shared/ui';

import type { MyMatch } from '../api/useMyMatches';
import { useScoreContests } from '../api/useScoreContests';
import { matchWhen, sideLabel, totals } from '../model/matchDisplay';
import { goalsText } from '../model/scoreContest';
import { ScoreContestCard } from './ScoreContests';
import { ScoreProposal } from './ScoreProposal';

/**
 * #297, under the scoreboard of a match against a team of the app: the button to contest the
 * score for that team's captain and managers; once contested, the answer to give, or who the
 * match waits for. Nothing otherwise.
 */
export function ScoreContestNote({ match }: { match: MyMatch }) {
  const { colors } = useTheme();
  const [contesting, setContesting] = useState(false);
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
  if (!match.canContestScore || !recorded) return null;
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line px-3 py-2.5">
      <Text className="min-w-[200px] flex-1 font-body text-xs leading-4 text-ink-muted">
        Ce score n’est pas le bon ? Donne le vrai au nom de {names.b}, avant la validation du match.
      </Text>
      <Button
        label="Contester le score"
        variant="secondary"
        size="sm"
        onPress={() => setContesting(true)}
      />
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
