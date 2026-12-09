import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Crest } from './Crest';
import { useWideLayout } from './useWideLayout';

/** One side of the board: its name, a line under it, a tag on its own line, its crest. */
export type ScoreboardSide = {
  name: string;
  /** On its own line under the details, as a small yellow pill: "Ton équipe". */
  tag?: string;
  /** Under the name: "5 joueurs". */
  detail?: string;
  /** The player's side: its name in the brand colour. */
  mine?: boolean;
  /** The team's logo (#45, #175), a full URL; a shield until it has one. */
  crestUri?: string | null;
  /** The team's colour code ("BLUE"...), for the shield; none for a side composed by hand. */
  color?: string | null;
};

const RESULT = {
  win: 'text-success',
  draw: 'text-ink-muted',
  loss: 'text-danger',
} as const;

/**
 * The scoreboard at the top of a match (#45), the same on "Noter" and on the match's page: a
 * line with the day and place on the left and a status badge on the right, then the two sides
 * facing each other with their crests, and the score in the middle with the result under it.
 * `center` replaces the score while it is being entered (the counters), `footer` holds what
 * comes under the board inside it (a save button, an error). On a phone, give the score the
 * `md` size: each side then keeps a third of the board for its name.
 */
export function Scoreboard({
  meta,
  badge,
  left,
  right,
  center,
  result,
  footer,
  wideCenter = false,
}: {
  /** "MER. 11 NOV. · LE FIVE PARIS 13 · 5 C. 5" */
  meta: string;
  badge?: ReactNode;
  left: ScoreboardSide;
  right: ScoreboardSide;
  /** The score (ScoreBoxes) or the counters to enter it. */
  center: ReactNode;
  /** For the player: "Victoire", "Défaite", "Match nul". */
  result?: { label: string; tone: keyof typeof RESULT } | null;
  footer?: ReactNode;
  /**
   * The centre is wide (the counters to enter the score): on a phone it goes under the two sides
   * instead of between them, which would leave the names no room.
   */
  wideCenter?: boolean;
}) {
  const wide = useWideLayout();
  const middle = (
    <View className="items-center gap-1.5">
      {center}
      {result ? (
        <Text
          className={`font-display-bold text-sm uppercase tracking-widest ${RESULT[result.tone]}`}
        >
          {result.label}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View className="gap-3 rounded-[24px] border-2 border-brand bg-surface px-5 py-4">
      <View className="min-h-7 flex-row flex-wrap items-center justify-between gap-2">
        {/* Two lines on a phone, beside the badge: the place reads whole instead of "URBA…". */}
        <Text
          numberOfLines={wide ? 1 : 2}
          className={`min-w-0 flex-1 font-body-bold text-xs uppercase text-ink-muted ${wide ? 'tracking-widest' : 'tracking-wider'}`}
        >
          {meta}
        </Text>
        {badge}
      </View>
      {/* Three columns, the sides of the same width: the score stays in the middle and both
          crests sit at the same distance from it, whatever the names. */}
      {wideCenter && !wide ? (
        <>
          <View className="flex-row items-start justify-center gap-6">
            <Side side={left} align="end" wide={wide} />
            <Side side={right} align="start" wide={wide} />
          </View>
          {middle}
        </>
      ) : (
        <View
          className={`flex-row justify-center ${wide ? 'items-center gap-4' : 'items-start gap-2'}`}
        >
          <Side side={left} align="end" wide={wide} />
          {middle}
          <Side side={right} align="start" wide={wide} />
        </View>
      )}
      {footer}
    </View>
  );
}

/** On a wide window, the width of a side (crest and name), the same on both. */
const SIDE_WIDTH = 260;

/**
 * A side, like a TV scoreboard: the crest on the outside, the name between it and the score,
 * so both crests frame the board.
 */
function Side({
  side,
  align,
  wide,
}: {
  side: ScoreboardSide;
  align: 'start' | 'end';
  wide: boolean;
}) {
  const crest = (
    <Crest name={side.name} uri={side.crestUri} color={side.color} size={wide ? 64 : 40} />
  );
  // On a phone the side is too narrow for the crest beside the name: the crest goes above it and
  // the name gets two lines, so "Les Bleus du mercredi" reads whole instead of "L.".
  if (!wide) {
    return (
      <View className="min-w-0 flex-1 items-center gap-1.5">
        {crest}
        <Text
          numberOfLines={2}
          className={`text-center font-display text-lg uppercase leading-5 ${side.mine ? 'text-brand' : 'text-ink'}`}
        >
          {side.name}
        </Text>
        {side.detail ? (
          <Text numberOfLines={1} className="font-body text-xs leading-4 text-ink-muted">
            {side.detail}
          </Text>
        ) : null}
        {/* Tighter than on a wide window: "Ton équipe" fits a side a third of a phone wide. */}
        {side.tag ? (
          <Text
            numberOfLines={1}
            className="rounded-full bg-brand px-1.5 font-body-bold text-[10px] uppercase leading-5 text-on-brand"
          >
            {side.tag}
          </Text>
        ) : null}
      </View>
    );
  }
  // Three lines on both sides, the tag's kept empty when there is none: the names, the details
  // and the tags of the two sides stay on the same lines (#45).
  const text = (
    <View className={`min-w-0 flex-1 gap-1 ${align === 'end' ? 'items-end' : 'items-start'}`}>
      <Text
        numberOfLines={1}
        className={`font-display text-2xl uppercase leading-7 ${side.mine ? 'text-brand' : 'text-ink'}`}
      >
        {side.name}
      </Text>
      <Text numberOfLines={1} className="h-4 font-body text-xs leading-4 text-ink-muted">
        {side.detail ?? ''}
      </Text>
      <View className="h-5 justify-center">
        {side.tag ? (
          <Text
            numberOfLines={1}
            className="rounded-full bg-brand px-2 font-body-bold text-[10px] uppercase leading-5 tracking-widest text-on-brand"
          >
            {side.tag}
          </Text>
        ) : null}
      </View>
    </View>
  );
  return (
    <View
      style={wide ? { width: SIDE_WIDTH } : undefined}
      className={`min-w-0 flex-row items-center gap-3 ${wide ? '' : 'flex-1'}`}
    >
      {align === 'end' ? (
        <>
          {crest}
          {text}
        </>
      ) : (
        <>
          {text}
          {crest}
        </>
      )}
    </View>
  );
}
