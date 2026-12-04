import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Crest, FacePile, FinalBadge, ScoreBoxes } from '@/shared/ui';

import type { MyMatch } from '../api/useMyMatches';
import { matchWhen, outcome, sideLabel, totals } from '../model/matchDisplay';

/** The faces of a side, overlapping like a team photo: at most five, then "+3". */
function Faces({ players }: { players: NonNullable<MyMatch['sideA']>['players'] }) {
  return (
    <FacePile
      faces={(players ?? []).map((player) => ({
        id: player.id,
        name: player.displayName ?? '?',
        photoUri: apiUrl(player.photoUrl),
      }))}
    />
  );
}

/**
 * One match as a card (#32, #45), the same in "Mes matchs" and in "Noter": when and where,
 * both sides with their faces and the score in the middle, the player's side always on the
 * left, the result for them. Without a score, "Score à saisir" when the player manages a side,
 * else "En attente". Tapping it opens the match's page, unless `onPress` says otherwise.
 * `badge` goes top right before the result (the time left to rate), `footer` under the board
 * (who is left to rate).
 */
export function MatchCard({
  match,
  badge,
  footer,
  onPress,
}: {
  match: MyMatch;
  badge?: ReactNode;
  footer?: ReactNode;
  onPress?: () => void;
}) {
  const sum = totals(match.score);
  const result = outcome(match.score, match.mySide);
  const toScore = !sum && (match.canManage?.length ?? 0) > 0;
  const resultStyle =
    result === 'Victoire'
      ? 'bg-success-soft text-success'
      : result === 'Défaite'
        ? 'bg-danger-soft text-danger'
        : 'bg-raised text-ink-muted';
  // The player's side on the left, like on "Noter" and the match's page (#45).
  const [leftKey, rightKey] = match.mySide === 'B' ? (['B', 'A'] as const) : (['A', 'B'] as const);

  const side = (key: 'A' | 'B', align: 'start' | 'end') => {
    const view = key === 'A' ? match.sideA : match.sideB;
    const mine = match.mySide === key;
    return (
      <View className={`min-w-0 flex-1 gap-2 ${align === 'end' ? 'items-end' : ''}`}>
        {/* #175: a side from a team shows its crest, on the outer edge of the card. */}
        <View
          className={`max-w-full flex-row items-center gap-2 ${align === 'end' ? 'flex-row-reverse' : ''}`}
        >
          {view?.teamId ? (
            <Crest
              name={sideLabel(view?.name, key)}
              uri={apiUrl(view.crestUrl)}
              color={view.color}
              size={26}
            />
          ) : null}
          <Text
            numberOfLines={1}
            className={`flex-shrink font-display-bold text-lg uppercase ${mine ? 'text-brand' : 'text-ink'}`}
          >
            {sideLabel(view?.name, key)}
            {mine ? ' · toi' : ''}
          </Text>
        </View>
        <Faces players={view?.players ?? []} />
      </View>
    );
  };

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'link'}
      accessibilityLabel={`Le match du ${matchWhen(match.playedAt)}`}
      onPress={
        onPress ?? (() => router.push({ pathname: '/match', params: { id: match.id ?? '' } }))
      }
      className="h-full gap-3 rounded-2xl border border-line bg-surface p-4 active:border-brand active:bg-raised"
    >
      <View className="min-h-7 flex-row items-center justify-between gap-2">
        <Text numberOfLines={1} className="flex-1 font-body-semibold text-sm text-ink-muted">
          {matchWhen(match.playedAt)}
          {match.location ? ` · ${match.location}` : ''}
        </Text>
        {badge}
        {/* Validated (#45): the score can no longer change, the same badge as on its page. */}
        {match.validatedAt ? <FinalBadge /> : null}
        {result ? (
          <Text
            className={`rounded-md px-2 py-0.5 font-display-bold text-sm uppercase ${resultStyle}`}
          >
            {result}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-3">
        {side(leftKey, 'start')}
        <View className="items-center gap-1.5">
          {/* The winning score in green, the losing one in red, like everywhere else (#45). */}
          {sum ? (
            <ScoreBoxes
              periods={(match.score ?? []).map((period) => {
                const a = period.sideA ?? 0;
                const b = period.sideB ?? 0;
                return leftKey === 'A' ? { left: a, right: b } : { left: b, right: a };
              })}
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
        {side(rightKey, 'end')}
      </View>
      {footer ? <View className="border-t border-line pt-3">{footer}</View> : null}
    </Pressable>
  );
}
