import { useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { useTheme, type ColorToken } from '@/shared/theme';
import {
  cardArt,
  radarArt,
  type ArtLook,
  type RadarArt,
  type RadarSpark,
} from '@/shared/theme/cardArt';
import { NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { formatRating } from '../model/cardDisplay';
import type { RadarLine } from '../model/myCard';
import { bestIndexes } from '../model/packCard';
import {
  badgeLayout,
  branchAngle,
  branchAt,
  compactLayout,
  LABEL,
  LABEL_GROWTH,
  valueAt,
} from '../model/radarBadge';
import { lineTrend } from '../model/radarHighlights';
import { BestStar } from './BestStar';
import { useMovingValues } from './useMovingValues';

/** Room around the badge for the glow and the spark, in px. */
const PAD = 16;

const corner = (index: number, count: number, r: number) => {
  const angle = branchAngle(index, count);
  return [r * Math.cos(angle), r * Math.sin(angle)] as const;
};
const points = (radii: readonly number[]) =>
  radii
    .map((r, i) =>
      corner(i, radii.length, r)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ');

/** From 0 to 1, again and again: what the sheen and the spark move with. Still when reduced. */
function useLoop(ms: number): number {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0.5);
  useEffect(() => {
    if (reduced) return;
    const progress = new Animated.Value(0);
    const id = progress.addListener(({ value }) => setAt(value));
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: ms,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      progress.removeListener(id);
    };
  }, [reduced, ms]);
  return reduced ? 0.5 : at;
}

/**
 * From 0 to 1 with a spring each time another branch is selected: its tip pushes out of the gem
 * and settles back. 1 at once when motion is reduced.
 */
function usePop(selected: number, still: boolean): number {
  const reduced = useReducedMotion() || still;
  const [at, setAt] = useState(1);
  useEffect(() => {
    if (reduced) return;
    const progress = new Animated.Value(0);
    const id = progress.addListener(({ value }) => setAt(value));
    const spring = Animated.spring(progress, {
      toValue: 1,
      friction: 4,
      tension: 70,
      useNativeDriver: false,
    });
    spring.start();
    return () => {
      spring.stop();
      progress.removeListener(id);
    };
  }, [selected, reduced]);
  return reduced ? 1 : at;
}

/**
 * The radar of the profile, dressed like the player's card (#367): a hexagonal badge edged with
 * the frame's metal, a holographic sheen in the aura's colours turning inside, and the ratings
 * as a cut gem in the card's colour, lit from the top left. The selected branch catches the
 * light and a point shines on its tip, after the aura (a twinkle, a flame, a crystal, rings).
 * Each category's name and value sit around the badge, far enough to grow without touching it.
 * The numbers are also written under the chart (RG-21): the drawing is one image for screen
 * readers, the labels are buttons.
 * <p>
 * On the rating screen it is editable (#45): a finger on the badge takes the closest tip and
 * drags it, the sliders follow. There it holds still, so the tips stay under the finger.
 */
export function RadarBadge({
  lines,
  look,
  selected,
  onSelect,
  accent,
  maxRadius,
  showSelf = false,
  onChange,
  compact,
}: {
  lines: readonly RadarLine[];
  /** The card's pieces, as the API sends them. */
  look?: ArtLook | null;
  selected: number;
  onSelect: (index: number) => void;
  /** The card's accent, for the selected and the strongest labels. */
  accent: ColorToken;
  /** On a computer, the badge may grow up to this radius. */
  maxRadius?: number;
  /** Draws the player's own view, dashed (RG-15). */
  showSelf?: boolean;
  /** Makes the tips draggable, by half points from 1 to 10 (#45). */
  onChange?: (index: number, value: number) => void;
  /** A small badge of this size, without labels: the dragged one is named over it. */
  compact?: number;
}) {
  const [measured, setWidth] = useState(0);
  const width = compact ?? measured;
  const editable = onChange !== undefined;
  const dragging = useRef(-1);
  const [dragged, setDragged] = useState(-1);
  const count = lines.length;
  const pieces = cardArt(look);
  const art = radarArt(pieces);
  // The best ratings' stars shine in the aura's light, when the card has one.
  const aura = pieces.fx === 'none' ? null : art.glow;
  // Under the finger the values follow at once.
  const values = useMovingValues(
    lines.map((line) => line.value),
    !editable,
  );
  const selfValues = useMovingValues(
    lines.map((line) => line.selfValue),
    true,
  );
  const reduced = useReducedMotion() || editable;
  const [float] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, float]);

  if (count < 3) return null;
  const layout =
    width <= 0
      ? null
      : compact
        ? compactLayout(compact, count)
        : badgeLayout(width, count, maxRadius);
  const bests = bestIndexes(lines);

  // The finger, from the badge's centre: the layer that takes it is the badge's square.
  const box = layout ? layout.radius + PAD : 0;
  const drag = (event: GestureResponderEvent, grant: boolean) => {
    if (!layout || !onChange) return;
    const x = event.nativeEvent.locationX - box;
    const y = event.nativeEvent.locationY - box;
    if (grant) {
      dragging.current = branchAt(count, x, y);
      setDragged(dragging.current);
      onSelect(dragging.current);
    }
    if (dragging.current >= 0) {
      onChange(dragging.current, valueAt(layout.scale, count, dragging.current, x, y));
    }
  };
  const draggedLine = lines[dragged];

  return (
    // Into the panel's side padding: the labels may reach its edge, the badge gains the room.
    <View
      style={compact ? { width: compact, height: compact } : { marginHorizontal: -10 }}
      onLayout={
        compact ? undefined : (event) => setWidth(Math.floor(event.nativeEvent.layout.width))
      }
    >
      {layout ? (
        <View style={{ height: layout.height }}>
          <Animated.View
            style={{
              position: 'absolute',
              left: layout.cx - layout.radius - PAD,
              top: layout.cy - layout.radius - PAD,
              transform: [
                { perspective: 900 },
                {
                  rotateX: float.interpolate({ inputRange: [0, 1], outputRange: ['7deg', '3deg'] }),
                },
                {
                  rotateY: float.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['-6deg', '6deg'],
                  }),
                },
                { translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
              ],
            }}
          >
            <Badge
              art={art}
              radius={layout.radius}
              scale={layout.scale}
              values={values.map((value) => value ?? 0)}
              shown={lines.map((line) => line.value !== null)}
              selected={selected}
              self={showSelf ? selfValues : null}
              still={editable}
            />
            {editable ? (
              <View
                accessibilityLabel="Tire une pointe du graphe pour changer la note de sa catégorie"
                style={{ position: 'absolute', top: 0, left: 0, width: 2 * box, height: 2 * box }}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
                onResponderGrant={(event) => drag(event, true)}
                onResponderMove={(event) => drag(event, false)}
                onResponderRelease={() => {
                  dragging.current = -1;
                  setDragged(-1);
                }}
              />
            ) : null}
          </Animated.View>
          {/* Small, the badge has no labels: the tip under the finger is named over it. */}
          {compact && draggedLine ? (
            <View
              pointerEvents="none"
              className="absolute left-0 right-0 items-center"
              style={{ top: -14 }}
            >
              <DragTag line={draggedLine} accent={accent} />
            </View>
          ) : null}
          {(compact ? [] : lines).map((line, index) => (
            <BadgeLabel
              key={line.code}
              line={line}
              x={layout.labels[index]!.x}
              y={layout.labels[index]!.y}
              active={index === selected}
              strong={bests.includes(index)}
              aura={aura}
              still={editable}
              accent={accent}
              onPress={() => onSelect(index)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Badge({
  art,
  radius,
  scale,
  values,
  shown,
  selected,
  self,
  still,
}: {
  art: RadarArt;
  radius: number;
  scale: number;
  values: readonly number[];
  shown: readonly boolean[];
  selected: number;
  /** The player's own view, when shown. */
  self: readonly (number | null | undefined)[] | null;
  /** No pop when the tips are dragged. */
  still: boolean;
}) {
  // SVG ids are global to the page on the web: one set per badge.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const count = values.length;
  const size = 2 * (radius + PAD);
  const rim = Math.max(5, radius * 0.045);
  const inner = radius - rim;
  const pop = usePop(selected, still);
  // The selected tip comes out of the gem, then settles (with the spring's small rebound).
  const gem = values.map(
    (value, i) =>
      ((scale * Math.max(0, Math.min(10, value))) / 10) *
      (i === selected ? 1 + 0.12 * (1 - pop) : 1),
  );
  const shape = points(gem);
  const tip = corner(selected, count, gem[selected] ?? 0);

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
      accessibilityRole="image"
      accessibilityLabel="Graphe de tes catégories. Les notes sont écrites autour et détaillées dessous."
    >
      <Defs>
        <LinearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="1">
          {art.rim.map((colour, i) => (
            <Stop key={i} offset={i / (art.rim.length - 1)} stopColor={colour} />
          ))}
        </LinearGradient>
        <RadialGradient id={`in${id}`} cx="35%" cy="25%" r="85%">
          <Stop offset="0" stopColor={art.inside[0]} />
          <Stop offset="0.45" stopColor={art.inside[1]} />
          <Stop offset="1" stopColor={art.inside[2]} />
        </RadialGradient>
        <LinearGradient id={`gem${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={art.light} />
          <Stop offset="1" stopColor={art.shade} />
        </LinearGradient>
        <RadialGradient id={`halo${id}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={art.spark.core} stopOpacity={0.9} />
          <Stop offset="0.35" stopColor={art.spark.halo} stopOpacity={0.55} />
          <Stop offset="1" stopColor={art.spark.halo} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* The metal edge, then the night inside it. */}
      <Polygon points={points(values.map(() => radius))} fill={`url(#rim${id})`} />
      <Polygon points={points(values.map(() => inner))} fill={`url(#in${id})`} />

      {/* The scale: rings at 2.5, 5, 7.5 and 10, and the spokes, the selected one lit. */}
      {[0.25, 0.5, 0.75, 1].map((level) => (
        <Polygon
          key={level}
          points={points(values.map(() => scale * level))}
          fill="none"
          stroke={art.scale}
          strokeWidth={1}
        />
      ))}
      {values.map((_, i) => {
        const [x, y] = corner(i, count, scale);
        return <Line key={i} x1={0} y1={0} x2={x} y2={y} stroke={art.scale} strokeWidth={1} />;
      })}
      {/* The selected branch, a fine line in the gem's light out to the 10. */}
      {shown[selected] ? (
        <Line
          x1={tip[0]}
          y1={tip[1]}
          x2={corner(selected, count, scale)[0]}
          y2={corner(selected, count, scale)[1]}
          stroke={art.edge}
          strokeOpacity={0.55}
          strokeWidth={1.5}
          strokeDasharray="2 4"
          strokeLinecap="round"
        />
      ) : null}

      {/* The gem: one colour on every face, fine ridges and a clean edge. */}
      <Polygon points={shape} fill={`url(#gem${id})`} />
      {gem.map((r, i) => {
        const [x, y] = corner(i, count, r);
        return <Line key={i} x1={0} y1={0} x2={x} y2={y} stroke={art.ridge} strokeWidth={1} />;
      })}
      <Polygon
        points={shape}
        fill="none"
        stroke={art.edge}
        strokeOpacity={0.9}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />

      {self && self.some((value) => value != null) ? (
        <Polygon
          points={points(self.map((value) => (scale * Math.max(0, Math.min(10, value ?? 0))) / 10))}
          fill="none"
          stroke={art.self}
          strokeWidth={2}
          strokeDasharray="6 5"
          strokeLinejoin="round"
        />
      ) : null}

      {/* The aura's spark on the selected tip only. */}
      {shown[selected] ? (
        <Spark x={tip[0]} y={tip[1]} kind={art.spark.kind} halo={`url(#halo${id})`} art={art} />
      ) : null}
    </Svg>
  );
}

/** The point on the selected tip, shining after the card's aura. */
function Spark({
  x,
  y,
  kind,
  halo,
  art,
}: {
  x: number;
  y: number;
  kind: RadarSpark;
  halo: string;
  art: RadarArt;
}) {
  const at = useLoop(kind === 'rings' ? 1600 : 2400);
  const wave = 0.5 + 0.5 * Math.sin(at * 2 * Math.PI);
  const core = art.spark.core;
  let shine = null;
  if (kind === 'twinkle') {
    const r = 9 + 3 * wave;
    const q = 2;
    shine = (
      <Path
        d={`M 0 ${-r} Q ${q} ${-q} ${r} 0 Q ${q} ${q} 0 ${r} Q ${-q} ${q} ${-r} 0 Q ${-q} ${-q} 0 ${-r} Z`}
        fill={core}
        opacity={0.9}
        transform={`translate(${x} ${y}) rotate(${at * 90})`}
      />
    );
  } else if (kind === 'flame') {
    const h = 15 + 5 * wave;
    shine = (
      <Path
        d={`M 0 ${-h} C 6 ${-h / 2} 7 -2 0 4 C -7 -2 -6 ${-h / 2} 0 ${-h} Z`}
        fill={art.spark.halo}
        opacity={0.85}
        transform={`translate(${x} ${y})`}
      />
    );
  } else if (kind === 'crystal') {
    shine = (
      <G transform={`translate(${x} ${y}) rotate(${at * 60})`}>
        {[0, 60, 120].map((angle) => (
          <Line
            key={angle}
            x1={-12 * Math.cos((angle * Math.PI) / 180)}
            y1={-12 * Math.sin((angle * Math.PI) / 180)}
            x2={12 * Math.cos((angle * Math.PI) / 180)}
            y2={12 * Math.sin((angle * Math.PI) / 180)}
            stroke={core}
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.85}
          />
        ))}
      </G>
    );
  } else if (kind === 'rings') {
    shine = (
      <Circle
        cx={x}
        cy={y}
        r={6 + 16 * at}
        fill="none"
        stroke={art.spark.halo}
        strokeWidth={2}
        opacity={0.8 * (1 - at)}
      />
    );
  }
  return (
    <G>
      <Circle cx={x} cy={y} r={9 + 2 * wave} fill={halo} />
      {shine}
      <Circle cx={x} cy={y} r={3} fill={core} />
    </G>
  );
}

/**
 * A category around the badge: its short name, then its value with the way it went (▲ ▼). The
 * selected one grows with a spring into a block of the card's colour, its value in a dark notch;
 * the best ones are written in that colour, with the card's filled star.
 */
function BadgeLabel({
  line,
  x,
  y,
  active,
  strong,
  aura,
  still,
  accent,
  onPress,
}: {
  line: RadarLine;
  x: number;
  y: number;
  active: boolean;
  strong: boolean;
  aura: string | null;
  still: boolean;
  accent: ColorToken;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [grow] = useState(() => new Animated.Value(active ? 1 : 0));
  useEffect(() => {
    const toValue = active ? 1 : 0;
    if (reduced) {
      grow.setValue(toValue);
      return;
    }
    Animated.spring(grow, {
      toValue,
      speed: 18,
      bounciness: active ? 12 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [active, reduced, grow]);
  const trend = line.shown ? lineTrend(line.change) : 'flat';
  const lit = active || strong;
  const tone = lit ? colors[accent] : colors.ink;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x - LABEL.width / 2,
        top: y - LABEL.height / 2,
        width: LABEL.width,
        height: LABEL.height,
        opacity: line.shown || active ? 1 : 0.55,
        transform: [
          { scale: grow.interpolate({ inputRange: [0, 1], outputRange: [1, LABEL_GROWTH] }) },
        ],
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${line.name}, ${line.shown ? formatRating(line.value) : 'pas encore assez de notes'}`}
        aria-pressed={active}
        className="h-full w-full items-center justify-center"
      >
        {/* Selected, the label becomes a slanted block of the card's colour, like the app's tabs
            and the "Points forts" chips: the name on it, the value set in a dark notch. */}
        <View
          className="items-center rounded-md"
          style={
            active
              ? {
                  backgroundColor: colors[accent],
                  transform: [{ skewX: '-8deg' }],
                  paddingHorizontal: 3,
                  paddingTop: 1,
                  paddingBottom: 3,
                  boxShadow: `0 2px 10px ${colors[accent]}66`,
                }
              : undefined
          }
        >
          <View className="flex-row items-center gap-1">
            {/* A best rating has the card's star, filled; on the block too. */}
            {strong ? (
              <BestStar
                color={active ? colors.canvas : colors[accent]}
                size={11}
                aura={active ? null : aura}
                animated={!still}
              />
            ) : null}
            <Text
              className="font-display-bold text-sm tracking-widest"
              style={{ color: active ? colors.canvas : lit ? tone : colors['ink-muted'] }}
            >
              {line.short}
            </Text>
          </View>
          <View
            className="rounded px-1"
            style={active ? { backgroundColor: colors.canvas } : undefined}
          >
            <Text className="font-display text-xl leading-6" style={{ color: tone }}>
              {formatRating(line.value)}
              {trend !== 'flat' ? (
                <Text
                  className="text-xs"
                  style={{ color: trend === 'up' ? colors.success : colors.danger }}
                >
                  {trend === 'up' ? ' ▲' : ' ▼'}
                </Text>
              ) : null}
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Over the small badge, the category under the finger and the value it gives. */
function DragTag({ line, accent }: { line: RadarLine; accent: ColorToken }) {
  const { colors } = useTheme();
  return (
    <View
      className="flex-row items-baseline gap-1 rounded-md px-2"
      style={{ backgroundColor: colors[accent], transform: [{ skewX: '-8deg' }] }}
    >
      <Text className="font-display-bold text-xs tracking-widest" style={{ color: colors.canvas }}>
        {line.short}
      </Text>
      <Text className="font-display text-base" style={{ color: colors.canvas }}>
        {formatRating(line.value)}
      </Text>
    </View>
  );
}
