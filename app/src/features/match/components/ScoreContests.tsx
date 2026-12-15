import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  Button,
  ConfirmButton,
  Crest,
  Icon,
  Panel,
  RequestCard,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';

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

/**
 * One contested score to answer. On a wide window, a small scoreboard: the two teams facing each
 * other, the recorded score giving way to the proposed one between them, then the answer on its
 * own line. On a phone, the same from top to bottom. On the match's own page (`linked` false), no
 * link to it nor its teams, date and place: the scoreboard right above says them.
 */
export function ScoreContestCard({
  contest,
  linked = true,
}: {
  contest: ScoreContestToAnswer;
  linked?: boolean;
}) {
  const { matchId, mySide } = contest;
  const wide = useWideLayout();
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

  const [mine, them] = sides;
  const scores = (
    <ScoreChange
      from={goalsText(recorded, mySide)}
      to={goalsText(proposed, mySide)}
      stretched={!wide}
    />
  );
  const origin = `${
    linked
      ? `${matchWhen(contest.playedAt)}${contest.location ? ` · ${contest.location}` : ''} · proposé par`
      : 'Proposé par'
  } ${contest.proposedByName ?? 'l’autre équipe'}`;
  const refuse = (
    <Button
      label="Proposer un autre score"
      variant="secondary"
      size="sm"
      disabled={answer.isPending}
      onPress={() => setProposing(true)}
    />
  );
  const agree = (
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
  );
  const toMatch = (content: ReactNode) =>
    linked ? (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Voir le match ${names.a} contre ${names.b}`}
        onPress={() => router.push({ pathname: '/match', params: { id: matchId } })}
        className="active:opacity-80"
      >
        {content}
      </Pressable>
    ) : (
      content
    );
  // In the list, the panel's title says "Score contesté" already.
  const tag = linked ? 'À répondre' : 'Score contesté';
  const deadline = answerByText(contest.answerBy, matchWhen);
  const proposal = proposing ? (
    <ScoreProposal
      matchId={matchId}
      kind="propose"
      refused={proposed}
      names={names}
      mySide={mySide}
      onClose={() => setProposing(false)}
    />
  ) : null;

  if (wide) {
    return (
      <RequestCard tag={tag} aside={deadline}>
        {toMatch(
          <View className="flex-row items-center justify-center gap-6 py-2">
            {linked && mine ? <Team name={mine.name} look={mine.look} mine /> : null}
            {scores}
            {linked && them ? <Team name={them.name} look={them.look} /> : null}
          </View>,
        )}
        <View className="flex-row items-center gap-4 border-t border-line pt-3">
          <Text className="min-w-0 flex-1 font-body text-xs leading-4 text-ink-muted">
            {origin}
          </Text>
          {refuse}
          {agree}
        </View>
        {proposal}
      </RequestCard>
    );
  }

  return (
    <RequestCard tag={tag} aside={deadline} decline={refuse} action={agree}>
      {toMatch(
        <View className="gap-3">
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
          {scores}
          <Text className="font-body text-xs leading-4 text-ink-muted">{origin}</Text>
        </View>,
      )}
      {proposal}
    </RequestCard>
  );
}

/** A team on the wide scoreboard: crest and name together against the score, mine on the left. */
function Team({
  name,
  look,
  mine = false,
}: {
  name: string;
  look: ScoreContestToAnswer['sideA'];
  mine?: boolean;
}) {
  return (
    <View
      className={`min-w-0 flex-1 items-center justify-end gap-3 ${mine ? 'flex-row' : 'flex-row-reverse'}`}
    >
      <Crest name={name} uri={apiUrl(look.crestUrl)} color={look.color} size={40} />
      <Text
        className={`min-w-0 shrink font-display-bold text-xl uppercase leading-6 ${
          mine ? 'text-right text-brand' : 'text-left text-ink'
        }`}
      >
        {name}
      </Text>
    </View>
  );
}

/** The score recorded, then the one proposed in its place, which stands out. */
function ScoreChange({ from, to, stretched }: { from: string; to: string; stretched: boolean }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-3">
      <ScoreTile label="Enregistré" value={from} stretched={stretched} />
      <Icon name="arrow-right" size={18} color={colors['ink-muted']} />
      <ScoreTile label="Proposé" value={to} stretched={stretched} highlighted />
    </View>
  );
}

function ScoreTile({
  label,
  value,
  stretched,
  highlighted = false,
}: {
  label: string;
  value: string;
  /** On a phone the two share the width; else they keep their own. */
  stretched: boolean;
  highlighted?: boolean;
}) {
  return (
    <View
      className={`items-center rounded-xl border px-3 py-2 ${stretched ? 'min-w-0 flex-1' : 'w-28'} ${
        highlighted ? 'border-brand bg-brand-soft' : 'border-line bg-surface'
      }`}
    >
      <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
        {label}
      </Text>
      <Text className={`font-display text-3xl ${highlighted ? 'text-ink' : 'text-ink-muted'}`}>
        {value}
      </Text>
    </View>
  );
}
