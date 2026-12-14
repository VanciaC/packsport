import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, Text, View } from 'react-native';

import { Crest } from './Crest';
import { CENTER_GAP, CREST_GAP, scoreboardSideWidth, WIDE_CREST } from './scoreboardFit';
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
  // #289: on a wide window both sides take the width of the longer name, measured on one line.
  const [names, setNames] = useState<[number | undefined, number | undefined]>([
    undefined,
    undefined,
  ]);
  // The names' heights on their lines: both sides take the taller, so when one name wraps the
  // details and tags under them stay on the same lines (#289).
  const [heights, setHeights] = useState<[number, number]>([0, 0]);
  const nameHeight = Math.max(...heights);
  const measureHeight = (index: 0 | 1) => (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setHeights((before) => {
      if (before[index] === height) return before;
      const next: [number, number] = [...before];
      next[index] = height;
      return next;
    });
  };
  const [board, setBoard] = useState<number>();
  const [centerWidth, setCenterWidth] = useState<number>();
  const sideWidth = scoreboardSideWidth({ names, board, center: centerWidth });
  const measureName = (index: 0 | 1) => (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setNames((before) => {
      if (before[index] === width) return before;
      const next: [number | undefined, number | undefined] = [...before];
      next[index] = width;
      return next;
    });
  };
  const middle = (
    <View
      onLayout={wide ? (event) => setCenterWidth(event.nativeEvent.layout.width) : undefined}
      className="items-center gap-1.5"
    >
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
            <Side
              side={left}
              align="end"
              wide={wide}
              nameHeight={nameHeight}
              onNameLayout={measureHeight(0)}
            />
            <Side
              side={right}
              align="start"
              wide={wide}
              nameHeight={nameHeight}
              onNameLayout={measureHeight(1)}
            />
          </View>
          {middle}
        </>
      ) : (
        <View
          onLayout={wide ? (event) => setBoard(event.nativeEvent.layout.width) : undefined}
          style={wide ? { gap: CENTER_GAP } : undefined}
          className={`flex-row justify-center ${wide ? 'items-center' : 'items-start gap-2'}`}
        >
          <Side
            side={left}
            align="end"
            wide={wide}
            width={sideWidth}
            nameHeight={nameHeight}
            onNameLayout={measureHeight(0)}
          />
          {middle}
          <Side
            side={right}
            align="start"
            wide={wide}
            width={sideWidth}
            nameHeight={nameHeight}
            onNameLayout={measureHeight(1)}
          />
        </View>
      )}
      {/* The two names on one line, out of sight: their widths size the sides (#289). */}
      {wide
        ? [left, right].map((side, index) => (
            <Text
              key={index}
              aria-hidden
              pointerEvents="none"
              onLayout={measureName(index as 0 | 1)}
              numberOfLines={1}
              style={{ position: 'absolute', left: 0, top: 0, opacity: 0 }}
              className={NAME_WIDE}
            >
              {side.name}
            </Text>
          ))
        : null}
      {footer}
    </View>
  );
}

/** On a wide window, the width of a side until the names are measured. */
const SIDE_WIDTH = 260;

/** The name of a side on a wide window: measured out of sight with the same font. */
const NAME_WIDE = 'font-display text-2xl uppercase leading-7';

/**
 * A side, like a TV scoreboard: the crest on the outside, the name between it and the score,
 * so both crests frame the board.
 */
function Side({
  side,
  align,
  wide,
  width,
  nameHeight,
  onNameLayout,
}: {
  side: ScoreboardSide;
  align: 'start' | 'end';
  wide: boolean;
  /** On a wide window, the width both sides share (scoreboardSideWidth). */
  width?: number;
  /** The taller of the two names: the block of each name takes it (#289). */
  nameHeight: number;
  /** Reports this name's own height, to work out `nameHeight`. */
  onNameLayout: (event: LayoutChangeEvent) => void;
}) {
  const crest = (
    <Crest name={side.name} uri={side.crestUri} color={side.color} size={wide ? WIDE_CREST : 40} />
  );
  // On a phone the side is too narrow for the crest beside the name: the crest goes above it and
  // the name wraps on as many lines as it needs, so it always reads whole (#289).
  if (!wide) {
    return (
      <View className="min-w-0 flex-1 items-center gap-1.5">
        {crest}
        <View style={{ minHeight: nameHeight }} className="w-full">
          <Text
            onLayout={onNameLayout}
            className={`text-center font-display text-lg uppercase leading-5 ${side.mine ? 'text-brand' : 'text-ink'}`}
          >
            {side.name}
          </Text>
        </View>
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
  // and the tags of the two sides stay on the same lines (#45). The name is never cut (#289):
  // when the board is too narrow for it on one line, it wraps.
  const text = (
    <View className={`min-w-0 flex-1 gap-1 ${align === 'end' ? 'items-end' : 'items-start'}`}>
      {/* The last lines of both names on the same line, whatever their number of lines. */}
      <View style={{ minHeight: nameHeight }} className="max-w-full justify-end">
        <Text
          onLayout={onNameLayout}
          className={`${NAME_WIDE} ${align === 'end' ? 'text-right' : 'text-left'} ${side.mine ? 'text-brand' : 'text-ink'}`}
        >
          {side.name}
        </Text>
      </View>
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
      style={wide ? { width: width ?? SIDE_WIDTH, gap: CREST_GAP } : undefined}
      className={`min-w-0 flex-row items-center ${wide ? '' : 'flex-1 gap-3'}`}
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
