import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { agree, agreeAll } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  Button,
  Icon,
  Notice,
  usePressScale,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';

import { useManOfTheMatch, useVoteManOfTheMatch, type Ballot } from '../api/useManOfTheMatch';

type Candidate = NonNullable<Ballot['candidates']>[number];

/**
 * The man-of-the-match vote (US-25, #45), right after rating the teammates: the candidates as
 * player cards, each with what they did in the match (goals, assists, when entered) and their
 * votes. The player picks a card (filled in yellow), then "Valider mon vote"; they can change
 * it while the vote is open. The cards keep their place (by team, then by name): votes never
 * reorder them under the finger. The current leaders wear the trophy; after a draw everyone is
 * a candidate.
 */
export function ManOfTheMatchVote({ matchId }: { matchId: string }) {
  const { colors } = useTheme();
  const ballot = useManOfTheMatch(matchId);
  const vote = useVoteManOfTheMatch(matchId);
  const showError = useErrorToast();
  const wide = useWideLayout();
  // The card picked, not sent yet; the vote sent until then.
  const [picked, setPicked] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (ballot.isPending) {
    return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du vote" />;
  }
  if (!ballot.data) {
    return <Notice tone="error" message="Le vote n’a pas pu être chargé. Réessaie plus tard." />;
  }
  const { myVote, open, winner } = ballot.data;
  const candidates = [...(ballot.data.candidates ?? [])].sort(
    (a, b) =>
      (a.side ?? '').localeCompare(b.side ?? '') ||
      (a.displayName ?? '').localeCompare(b.displayName ?? '', 'fr'),
  );
  const choice = picked ?? myVote ?? null;
  const changed = choice !== null && choice !== myVote;
  const nameOf = (id: string | null | undefined) =>
    candidates.find((candidate) => candidate.playerId === id)?.displayName;
  const pickedName = nameOf(choice);
  const votedName = nameOf(myVote);
  const send = async () => {
    if (!choice) return;
    const error = await vote.mutateAsync(choice).catch(() => 'Pas de connexion au serveur.');
    setSaved(error === null);
    showError(error);
  };
  const totalVotes = candidates.reduce((sum, candidate) => sum + (candidate.votes ?? 0), 0);
  // #183: "la meilleure joueuse" when every candidate is a woman.
  const sexes = candidates.map((candidate) => candidate.sex);

  // Where the vote stands. On a phone, above the list, so it is seen without scrolling.
  const footer = open ? (
    // The button only when there is something to send: a card picked that is not the vote
    // already sent. Otherwise a line says where the vote stands, never a dead button.
    changed ? (
      wide ? (
        <View className="flex-row flex-wrap items-center gap-3">
          <Button
            label={myVote ? 'Changer mon vote' : 'Valider mon vote'}
            icon="check"
            onPress={send}
            loading={vote.isPending}
          />
          <Text className="min-w-[160px] flex-1 font-body text-sm text-ink-muted">
            {`Ton vote : ${pickedName ?? '?'}`}
            {myVote ? ` (au lieu de ${votedName ?? '?'})` : ''}
          </Text>
        </View>
      ) : null
    ) : myVote ? (
      <View
        accessibilityLiveRegion="polite"
        className="flex-row items-center gap-3 rounded-xl bg-success-soft px-4 py-3"
      >
        <Icon name="check" size={20} strokeWidth={3} color={colors.success} />
        <Text className="min-w-0 flex-1 font-body text-sm text-ink">
          <Text className="font-body-bold text-success">
            {saved ? 'Vote enregistré' : 'Tu as voté'}
            {votedName ? ` pour ${votedName}` : ''}.
          </Text>
          {' Touche une autre carte pour changer, tant que le vote est ouvert.'}
        </Text>
      </View>
    ) : (
      <Text className="font-body text-sm text-ink-muted">
        {`Choisis ${agreeAll(sexes, 'ton joueur', 'ta joueuse')} du match, puis valide ton vote.`}
      </Text>
    )
  ) : null;

  return (
    <View className="gap-4 overflow-hidden rounded-[28px] border-2 border-highlight bg-surface p-5">
      <View className="flex-row items-center gap-3">
        <View
          className="h-12 w-12 items-center justify-center rounded-lg bg-highlight"
          style={{ transform: [{ skewX: '-10deg' }] }}
        >
          <View style={{ transform: [{ skewX: '10deg' }] }}>
            <Icon name="trophy" size={28} strokeWidth={2.2} color={colors['on-highlight']} />
          </View>
        </View>
        <View className="flex-1">
          {/* Neutral (#183): the vote may elect a man or a woman. */}
          <Text className="font-display text-3xl uppercase leading-8 text-ink">MVP du match</Text>
          <Text className="font-body text-sm text-ink-muted">
            {!open
              ? 'Le vote est fermé.'
              : winner
                ? `Vote pour ${agreeAll(sexes, 'le meilleur joueur', 'la meilleure joueuse')} de l’équipe gagnante.`
                : agreeAll(
                    sexes,
                    'Match nul : tous les joueurs peuvent être élus.',
                    'Match nul : toutes les joueuses peuvent être élues.',
                  )}
            {totalVotes > 0
              ? ` ${totalVotes} vote${totalVotes > 1 ? 's' : ''} pour l’instant.`
              : ''}
          </Text>
        </View>
      </View>

      {wide ? null : footer}
      {wide ? null : (
        // On a phone, one compact row each; the chosen one holds its own "Valider" button, right
        // under the finger, so the vote never waits behind a scroll.
        <View className="gap-2">
          {candidates.map((candidate) => (
            <CandidateRow
              key={candidate.playerId}
              candidate={candidate}
              chosen={candidate.playerId === choice}
              voted={candidate.playerId === myVote}
              share={totalVotes > 0 ? (candidate.votes ?? 0) / totalVotes : 0}
              disabled={!open || vote.isPending}
              confirm={
                open && changed && candidate.playerId === choice ? (
                  // Inside the row, itself filled in the brand colour once picked.
                  <Button
                    label={myVote ? 'Changer mon vote' : 'Valider mon vote'}
                    icon="check"
                    variant="inverse"
                    onPress={send}
                    loading={vote.isPending}
                  />
                ) : null
              }
              onPress={() => {
                setSaved(false);
                setPicked(candidate.playerId ?? null);
              }}
            />
          ))}
        </View>
      )}
      {wide ? (
        <View className="flex-row flex-wrap gap-3">
          {candidates.map((candidate) => (
            <CandidateCard
              key={candidate.playerId}
              candidate={candidate}
              chosen={candidate.playerId === choice}
              voted={candidate.playerId === myVote}
              share={totalVotes > 0 ? (candidate.votes ?? 0) / totalVotes : 0}
              disabled={!open || vote.isPending}
              onPress={() => {
                setSaved(false);
                setPicked(candidate.playerId ?? null);
              }}
            />
          ))}
        </View>
      ) : null}
      {wide ? footer : null}
    </View>
  );
}

function CandidateCard({
  candidate,
  chosen,
  voted,
  share,
  disabled,
  onPress,
}: {
  candidate: Candidate;
  /** Picked on screen: filled in yellow. */
  chosen: boolean;
  /** The vote already sent. */
  voted: boolean;
  /** Part of the votes, 0 to 1: the bar under the card. */
  share: number;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const press = usePressScale(0.95);
  const goals = candidate.stats?.GOALS;
  const assists = candidate.stats?.ASSISTS;
  const name = candidate.displayName ?? '?';

  return (
    <Animated.View style={[press.style, { flexGrow: 1, flexBasis: 150, maxWidth: 220 }]}>
      <Pressable
        {...press.handlers}
        accessibilityRole="radio"
        accessibilityState={{ checked: chosen, disabled }}
        accessibilityLabel={`${name}, ${candidate.votes ?? 0} vote${(candidate.votes ?? 0) > 1 ? 's' : ''}${
          candidate.leader
            ? `, ${agree(candidate.sex, 'homme', 'femme')} du match pour l’instant`
            : ''
        }`}
        disabled={disabled}
        onPress={onPress}
        className={`items-center gap-2 rounded-2xl border-2 p-3 ${
          chosen ? 'border-brand bg-brand' : 'border-line bg-canvas active:bg-raised'
        }`}
      >
        {candidate.leader ? (
          // On the chosen tile, itself in the brand colour, the badge turns over (#45): a yellow
          // trophy on yellow would not show.
          <View
            className={`absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full ${
              chosen ? 'bg-on-brand' : 'bg-highlight'
            }`}
          >
            <Icon
              name="trophy"
              size={18}
              strokeWidth={2.4}
              color={chosen ? colors.brand : colors['on-highlight']}
            />
          </View>
        ) : null}
        <Avatar name={name} photoUri={apiUrl(candidate.photoUrl)} size={56} />
        <Text
          numberOfLines={1}
          className={`font-display-bold text-lg uppercase ${chosen ? 'text-on-brand' : 'text-ink'}`}
        >
          {name}
        </Text>
        {/* What they did in the match, when the stats are entered. */}
        <View className="flex-row gap-3">
          {goals != null ? (
            <View className="flex-row items-center gap-1">
              <Icon name="ball" size={16} color={chosen ? colors['on-brand'] : colors.brand} />
              <Text
                className={`font-display-bold text-base ${chosen ? 'text-on-brand' : 'text-ink'}`}
              >
                {goals}
              </Text>
            </View>
          ) : null}
          {assists != null ? (
            <View className="flex-row items-center gap-1">
              <Icon name="boot" size={16} color={chosen ? colors['on-brand'] : colors.brand} />
              <Text
                className={`font-display-bold text-base ${chosen ? 'text-on-brand' : 'text-ink'}`}
              >
                {assists}
              </Text>
            </View>
          ) : null}
          {goals == null && assists == null ? (
            <Text className={`font-body text-xs ${chosen ? 'text-on-brand' : 'text-ink-muted'}`}>
              Stats non saisies
            </Text>
          ) : null}
        </View>
        <View className="h-1.5 w-full overflow-hidden rounded-full bg-line">
          <View
            className={`h-full rounded-full ${chosen ? 'bg-on-brand' : 'bg-brand'}`}
            style={{ width: `${Math.round(share * 100)}%` }}
          />
        </View>
        <Text
          className={`font-body-semibold text-xs ${chosen ? 'text-on-brand' : 'text-ink-muted'}`}
        >
          {voted ? 'Ton vote · ' : ''}
          {candidate.votes ?? 0} vote{(candidate.votes ?? 0) > 1 ? 's' : ''}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/**
 * A candidate on a phone: the face, the name with what they did, the votes as a thin bar, a
 * radio on the right. Chosen, the row fills in yellow and shows `confirm` under it.
 */
function CandidateRow({
  candidate,
  chosen,
  voted,
  share,
  disabled,
  confirm,
  onPress,
}: {
  candidate: Candidate;
  chosen: boolean;
  voted: boolean;
  share: number;
  disabled: boolean;
  confirm: ReactNode;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const goals = candidate.stats?.GOALS;
  const assists = candidate.stats?.ASSISTS;
  const name = candidate.displayName ?? '?';
  const votes = candidate.votes ?? 0;
  const ink = chosen ? 'text-on-brand' : 'text-ink';
  const muted = chosen ? 'text-on-brand' : 'text-ink-muted';
  return (
    <View
      className={`gap-3 rounded-2xl border-2 p-2.5 ${chosen ? 'border-brand bg-brand' : 'border-line bg-canvas'}`}
    >
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: chosen, disabled }}
        accessibilityLabel={`${name}, ${votes} vote${votes > 1 ? 's' : ''}${
          candidate.leader ? ', en tête' : ''
        }`}
        disabled={disabled}
        onPress={onPress}
        className="flex-row items-center gap-3"
      >
        <View>
          <Avatar name={name} photoUri={apiUrl(candidate.photoUrl)} size={44} />
          {candidate.leader ? (
            <View
              className={`absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full ${
                chosen ? 'bg-on-brand' : 'bg-highlight'
              }`}
            >
              <Icon
                name="trophy"
                size={12}
                strokeWidth={2.6}
                color={chosen ? colors.brand : colors['on-highlight']}
              />
            </View>
          ) : null}
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <View className="flex-row items-center gap-2">
            <Text
              numberOfLines={1}
              className={`min-w-0 flex-shrink font-display-bold text-base uppercase ${ink}`}
            >
              {name}
            </Text>
            {goals != null ? (
              <View className="flex-row items-center gap-0.5">
                <Icon name="ball" size={13} color={chosen ? colors['on-brand'] : colors.brand} />
                <Text className={`font-display-bold text-sm ${ink}`}>{goals}</Text>
              </View>
            ) : null}
            {assists != null ? (
              <View className="flex-row items-center gap-0.5">
                <Icon name="boot" size={13} color={chosen ? colors['on-brand'] : colors.brand} />
                <Text className={`font-display-bold text-sm ${ink}`}>{assists}</Text>
              </View>
            ) : null}
          </View>
          <View className="flex-row items-center gap-2">
            <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <View
                className={`h-full rounded-full ${chosen ? 'bg-on-brand' : 'bg-brand'}`}
                style={{ width: `${Math.round(share * 100)}%` }}
              />
            </View>
            <Text className={`font-body-semibold text-xs ${muted}`}>
              {voted ? 'Ton vote · ' : ''}
              {votes} vote{votes > 1 ? 's' : ''}
            </Text>
          </View>
        </View>
        <View
          className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
            chosen ? 'border-on-brand bg-on-brand' : 'border-line'
          }`}
        >
          {chosen ? <Icon name="check" size={14} strokeWidth={3} color={colors.brand} /> : null}
        </View>
      </Pressable>
      {confirm}
    </View>
  );
}
