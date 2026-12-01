import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon, ScoreBoxes } from '@/shared/ui';

import type { MyMatch } from '../api/useMyMatches';
import { matchWhen, outcome, sideLabel, totals } from '../model/matchDisplay';

/** The faces of a side, overlapping like a team photo: at most five, then "+3". */
function Faces({ players }: { players: NonNullable<MyMatch['sideA']>['players'] }) {
  const list = players ?? [];
  const shown = list.slice(0, 5);
  return (
    <View className="flex-row items-center">
      {shown.map((player, index) => (
        <View key={player.id} style={{ marginLeft: index === 0 ? 0 : -10 }}>
          <Avatar
            name={player.displayName ?? '?'}
            photoUri={apiUrl(player.photoUrl)}
            size={30}
            ring="surface"
          />
        </View>
      ))}
      {list.length > shown.length ? (
        <Text className="ml-1.5 font-body-bold text-xs text-ink-muted">
          +{list.length - shown.length}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * One match of "Mes matchs" (#32), like a scoreboard: when and where, both sides with their
 * faces and the score in the middle; the player's side is marked, and the result for them.
 * Without a score, "Score à saisir" when the player manages a side, else "En attente du score".
 * Tapping it opens the match's page, to enter the score and the stats (#156).
 */
export function MatchCard({ match }: { match: MyMatch }) {
  const { colors } = useTheme();
  const sum = totals(match.score);
  const result = outcome(match.score, match.mySide);
  const toScore = !sum && (match.canManage?.length ?? 0) > 0;
  const resultStyle =
    result === 'Victoire'
      ? 'bg-success-soft text-success'
      : result === 'Défaite'
        ? 'bg-danger-soft text-danger'
        : 'bg-raised text-ink-muted';

  const side = (key: 'A' | 'B') => {
    const view = key === 'A' ? match.sideA : match.sideB;
    const mine = match.mySide === key;
    return (
      <View className={`min-w-0 flex-1 gap-2 ${key === 'B' ? 'items-end' : ''}`}>
        <Text
          numberOfLines={1}
          className={`font-display-bold text-lg uppercase ${mine ? 'text-brand' : 'text-ink'}`}
        >
          {sideLabel(view?.name, key)}
          {mine ? ' · toi' : ''}
        </Text>
        <Faces players={view?.players ?? []} />
      </View>
    );
  };

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Le match du ${matchWhen(match.playedAt)}`}
      onPress={() => router.push({ pathname: '/match', params: { id: match.id ?? '' } })}
      className="h-full gap-3 rounded-2xl border border-line bg-surface p-4 active:border-brand active:bg-raised"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text numberOfLines={1} className="flex-1 font-body-semibold text-sm text-ink-muted">
          {matchWhen(match.playedAt)}
          {match.location ? ` · ${match.location}` : ''}
        </Text>
        {/* Validated (#45): the score can no longer change. Outlined and grey, so it does not
            read as a second result beside the coloured one. */}
        {match.validatedAt ? (
          <View
            accessible
            accessibilityLabel="Score définitif : il ne peut plus changer"
            className="flex-row items-center gap-1 rounded-md border border-line px-2 py-0.5"
          >
            <Icon name="check" size={13} strokeWidth={3} color={colors['ink-muted']} />
            <Text className="font-display-bold text-sm uppercase text-ink-muted">
              Score définitif
            </Text>
          </View>
        ) : null}
        {result ? (
          <Text
            className={`rounded-md px-2 py-0.5 font-display-bold text-sm uppercase ${resultStyle}`}
          >
            {result}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-3">
        {side('A')}
        <View className="items-center gap-1.5">
          {/* The winning score in green, the losing one in red, like on "Noter" (#45). */}
          {sum ? (
            <ScoreBoxes
              periods={(match.score ?? []).map((period) => ({
                left: period.sideA ?? 0,
                right: period.sideB ?? 0,
              }))}
            />
          ) : (
            <Text
              className={`rounded-md px-2 py-1 font-display-bold text-sm uppercase ${
                toScore ? 'bg-brand text-on-brand' : 'bg-raised text-ink-muted'
              }`}
            >
              {toScore ? 'Score à saisir' : 'En attente'}
            </Text>
          )}
          <Text className="font-body text-[11px] text-ink-muted">
            {match.playersPerSide} contre {match.playersPerSide}
          </Text>
        </View>
        {side('B')}
      </View>
    </Pressable>
  );
}
