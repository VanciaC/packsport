import { ActivityIndicator, Animated, Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon, Notice, usePressScale } from '@/shared/ui';

import { useManOfTheMatch, useVoteManOfTheMatch, type Ballot } from '../api/useManOfTheMatch';

type Candidate = NonNullable<Ballot['candidates']>[number];

/**
 * The man-of-the-match vote (US-25, #45), right after rating the teammates: the candidates as
 * player cards, each with what they did in the match (goals, assists, when entered) and their
 * votes. One tap votes, another card changes the vote while it is open. The current leaders
 * wear the trophy; after a draw everyone is a candidate.
 */
export function ManOfTheMatchVote({ matchId }: { matchId: string }) {
  const { colors } = useTheme();
  const ballot = useManOfTheMatch(matchId);
  const vote = useVoteManOfTheMatch(matchId);

  if (ballot.isPending) {
    return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du vote" />;
  }
  if (!ballot.data) {
    return <Notice tone="error" message="Le vote n’a pas pu être chargé. Réessaie plus tard." />;
  }
  const { candidates = [], myVote, open, winner } = ballot.data;
  const totalVotes = candidates.reduce((sum, candidate) => sum + (candidate.votes ?? 0), 0);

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
          <Text className="font-display text-3xl uppercase leading-8 text-ink">Homme du match</Text>
          <Text className="font-body text-sm text-ink-muted">
            {!open
              ? 'Le vote est fermé.'
              : winner
                ? 'Vote pour le meilleur joueur de l’équipe gagnante.'
                : 'Match nul : tous les joueurs peuvent être élus.'}
            {totalVotes > 0
              ? ` ${totalVotes} vote${totalVotes > 1 ? 's' : ''} pour l’instant.`
              : ''}
          </Text>
        </View>
      </View>

      {vote.data ? <Notice tone="error" message={vote.data} /> : null}

      <View className="flex-row flex-wrap gap-3">
        {candidates.map((candidate) => (
          <CandidateCard
            key={candidate.playerId}
            candidate={candidate}
            chosen={candidate.playerId === myVote}
            share={totalVotes > 0 ? (candidate.votes ?? 0) / totalVotes : 0}
            disabled={!open || vote.isPending}
            onPress={() => candidate.playerId && vote.mutate(candidate.playerId)}
          />
        ))}
      </View>
      {open && !myVote ? (
        <Text className="font-body text-xs text-ink-muted">
          Touche un joueur pour voter. Tu peux changer d’avis tant que le vote est ouvert.
        </Text>
      ) : null}
    </View>
  );
}

function CandidateCard({
  candidate,
  chosen,
  share,
  disabled,
  onPress,
}: {
  candidate: Candidate;
  chosen: boolean;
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
          candidate.leader ? ', homme du match pour l’instant' : ''
        }`}
        disabled={disabled}
        onPress={onPress}
        className={`items-center gap-2 rounded-2xl border-2 p-3 ${
          chosen ? 'border-brand bg-raised' : 'border-line bg-canvas active:bg-raised'
        }`}
      >
        {candidate.leader ? (
          <View className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-highlight">
            <Icon name="trophy" size={16} strokeWidth={2.4} color={colors['on-highlight']} />
          </View>
        ) : null}
        <Avatar name={name} photoUri={apiUrl(candidate.photoUrl)} size={56} />
        <Text numberOfLines={1} className="font-display-bold text-lg uppercase text-ink">
          {name}
        </Text>
        {/* What they did in the match, when the stats are entered. */}
        <View className="flex-row gap-3">
          {goals != null ? (
            <View className="flex-row items-center gap-1">
              <Icon name="ball" size={16} color={colors.brand} />
              <Text className="font-display-bold text-base text-ink">{goals}</Text>
            </View>
          ) : null}
          {assists != null ? (
            <View className="flex-row items-center gap-1">
              <Icon name="boot" size={16} color={colors.brand} />
              <Text className="font-display-bold text-base text-ink">{assists}</Text>
            </View>
          ) : null}
          {goals == null && assists == null ? (
            <Text className="font-body text-xs text-ink-muted">Stats non saisies</Text>
          ) : null}
        </View>
        <View className="h-1.5 w-full overflow-hidden rounded-full bg-line">
          <View
            className="h-full rounded-full bg-brand"
            style={{ width: `${Math.round(share * 100)}%` }}
          />
        </View>
        <Text className={`font-body-semibold text-xs ${chosen ? 'text-brand' : 'text-ink-muted'}`}>
          {chosen ? 'Ton vote · ' : ''}
          {candidate.votes ?? 0} vote{(candidate.votes ?? 0) > 1 ? 's' : ''}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
