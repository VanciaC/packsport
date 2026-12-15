import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Crest, FacePile, FinalBadge, ScoreBox, ScoreBoxes, zoomFrom } from '@/shared/ui';

import type { MyMatch } from '../api/useMyMatches';
import { matchStatus, matchWhen, outcome, sideLabel, totals } from '../model/matchDisplay';
import { isUpcoming, kickoffIn } from '../model/matchTabs';

/** Below this card width (a phone), the compact layout: see `MatchCard`. */
const COMPACT_WIDTH = 480;

/** On the compact card, the faces' size and the room they take at the end of each line. */
const COMPACT_FACE = 22;
const COMPACT_FACES_WIDTH = 84;

/**
 * The faces of a side, overlapping like a team photo: at most five, then "+3", fewer when the
 * side is too narrow for them (FacePile).
 */
function Faces({
  players,
  align,
  size,
}: {
  players: NonNullable<MyMatch['sideA']>['players'];
  align: 'start' | 'end';
  size: number;
}) {
  return (
    <FacePile
      align={align}
      size={size}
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
 * else "En attente"; before kickoff, when it is ("Dans 7 jours"). Tapping it opens the match's page, unless `onPress` says otherwise.
 * `badge` goes top right before the result (the time left to rate), `footer` under the board
 * (who is left to rate).
 *
 * On a narrow card (a phone, or a narrow column), the badges go on their own line under the date
 * and the score and the faces get smaller, so each side keeps room for its name and its faces.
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
  const [width, setWidth] = useState<number>();
  const compact = width !== undefined && width < COMPACT_WIDTH;
  const sum = totals(match.score);
  const result = outcome(match.score, match.mySide);
  const upcoming = isUpcoming(match);
  const toScore = !sum && !upcoming && (match.canManage?.length ?? 0) > 0;
  const resultStyle =
    result === 'Victoire'
      ? 'bg-success-soft text-success'
      : result === 'Défaite'
        ? 'bg-danger-soft text-danger'
        : 'bg-raised text-ink-muted';
  // The player's side on the left, like on "Noter" and the match's page (#45).
  const [leftKey, rightKey] = match.mySide === 'B' ? (['B', 'A'] as const) : (['A', 'B'] as const);

  // Two rows (#289): the names and the score, then the faces and "5 contre 5", so the faces of
  // both sides stay on the same line when only one name wraps.
  const name = (key: 'A' | 'B', align: 'start' | 'end') => {
    const view = key === 'A' ? match.sideA : match.sideB;
    const mine = match.mySide === key;
    return (
      <View
        className={`min-w-0 flex-1 flex-row items-center gap-2 ${align === 'end' ? 'flex-row-reverse' : ''}`}
      >
        {/* #175: a side from a team shows its crest, on the outer edge of the card. */}
        {view?.teamId ? (
          <Crest
            name={sideLabel(view?.name, key)}
            uri={apiUrl(view.crestUrl)}
            color={view.color}
            size={26}
          />
        ) : null}
        {/* Never cut (#289): a long name wraps, and "· toi" stays with its last word. */}
        <Text
          className={`min-w-0 flex-shrink font-display-bold text-lg uppercase leading-6 ${mine ? 'text-brand' : 'text-ink'} ${align === 'end' ? 'text-right' : ''}`}
        >
          {sideLabel(view?.name, key)}
          {mine ? '\u00a0·\u00a0toi' : ''}
        </Text>
      </View>
    );
  };
  const faces = (key: 'A' | 'B', align: 'start' | 'end') => (
    <View className={`min-w-0 flex-1 ${align === 'end' ? 'items-end' : ''}`}>
      <Faces
        players={(key === 'A' ? match.sideA : match.sideB)?.players ?? []}
        align={align}
        size={30}
      />
    </View>
  );

  // On a phone (#289), one line per side like a results list: crest, name (the whole width
  // left, wrapping when long), faces, and that side's goals at the end.
  const line = (key: 'A' | 'B') => {
    const view = key === 'A' ? match.sideA : match.sideB;
    const mine = match.mySide === key;
    const goals = sum ? (key === 'A' ? [sum.a, sum.b] : [sum.b, sum.a]) : null;
    return (
      <View className="min-h-9 flex-row items-center gap-2">
        {view?.teamId ? (
          <Crest
            name={sideLabel(view?.name, key)}
            uri={apiUrl(view.crestUrl)}
            color={view.color}
            size={COMPACT_FACE}
          />
        ) : null}
        <Text
          className={`min-w-0 flex-1 font-display-bold text-base uppercase leading-5 ${mine ? 'text-brand' : 'text-ink'}`}
        >
          {sideLabel(view?.name, key)}
          {mine ? '\u00a0·\u00a0toi' : ''}
        </Text>
        <View style={{ width: COMPACT_FACES_WIDTH }}>
          <Faces players={view?.players ?? []} align="end" size={COMPACT_FACE} />
        </View>
        {goals ? <ScoreBox value={goals[0]} other={goals[1]} size="sm" /> : null}
      </View>
    );
  };
  const status = (
    <Text
      key="status"
      className={`rounded-md px-2 py-0.5 font-display-bold text-sm uppercase ${
        toScore ? 'bg-brand text-on-brand' : 'bg-raised text-ink-muted'
      }`}
    >
      {upcoming ? kickoffIn(match.playedAt!) : toScore ? 'Score à saisir' : 'En attente'}
    </Text>
  );

  const when = (
    <Text
      numberOfLines={compact ? 2 : 1}
      className="flex-1 font-body-semibold text-sm text-ink-muted"
    >
      {matchWhen(match.playedAt)}
      {match.location ? ` · ${match.location}` : ''}
      {compact ? ` · ${match.playersPerSide} c. ${match.playersPerSide}` : ''}
    </Text>
  );
  const badges = [
    badge ? <View key="badge">{badge}</View> : null,
    // On a phone the status goes with the badges: the lines keep their width for the names.
    compact && !sum ? status : null,
    // Validated (#45): the score can no longer change, the same badge as on its page.
    match.validatedAt ? <FinalBadge key="final" /> : null,
    // #289: scored, not validated yet: when it will be, like on its page.
    !match.validatedAt && sum ? (
      <Text
        key="pending"
        className="rounded-md border border-line px-2 py-0.5 font-display-bold text-sm uppercase text-ink-muted"
      >
        {matchStatus(match).label.replace('Validation auto', 'Validation')}
      </Text>
    ) : null,
    result ? (
      <Text
        key="result"
        className={`rounded-md px-2 py-0.5 font-display-bold text-sm uppercase ${resultStyle}`}
      >
        {result}
      </Text>
    ) : null,
  ];

  return (
    <Pressable
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole={onPress ? 'button' : 'link'}
      accessibilityLabel={`Le match du ${matchWhen(match.playedAt)}`}
      onPress={(event) => {
        zoomFrom(event);
        if (onPress) onPress();
        else router.push({ pathname: '/match', params: { id: match.id ?? '' } });
      }}
      className="h-full gap-3 rounded-2xl border border-line bg-surface p-4 active:border-brand active:bg-raised"
    >
      {compact ? (
        <View className="gap-2">
          {when}
          {badges.some(Boolean) ? (
            <View className="flex-row flex-wrap items-center gap-2">{badges}</View>
          ) : null}
        </View>
      ) : (
        <View className="min-h-7 flex-row items-center justify-between gap-2">
          {when}
          {badges}
        </View>
      )}
      {compact ? (
        <View className="gap-1.5">
          {line(leftKey)}
          {line(rightKey)}
        </View>
      ) : (
        <View className="gap-2">
          <View className={`flex-row items-center gap-3`}>
            {name(leftKey, 'start')}
            {/* The winning score in green, the losing one in red, like everywhere else (#45). */}
            {sum ? (
              <ScoreBoxes
                size="md"
                periods={(match.score ?? []).map((period) => {
                  const a = period.sideA ?? 0;
                  const b = period.sideB ?? 0;
                  return leftKey === 'A' ? { left: a, right: b } : { left: b, right: a };
                })}
              />
            ) : (
              status
            )}
            {name(rightKey, 'end')}
          </View>
          <View className={`flex-row items-center gap-3`}>
            {faces(leftKey, 'start')}
            <Text className="font-body text-[11px] text-ink-muted">
              {match.playersPerSide} contre {match.playersPerSide}
            </Text>
            {faces(rightKey, 'end')}
          </View>
        </View>
      )}
      {footer ? <View className="border-t border-line pt-3">{footer}</View> : null}
    </Pressable>
  );
}
