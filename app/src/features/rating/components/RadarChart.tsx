import { useEffect, useId, useRef, useState } from 'react';
import { Animated, Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  type GProps,
  Line,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { useReducedMotion } from '@/shared/ui';

import type { RadarLine } from '../model/myCard';
import { bestIndexes } from '../model/packCard';
import { lineTrend } from '../model/radarHighlights';
import { formatRating } from '../model/cardDisplay';
import {
  labelPoint,
  nearestBranch,
  pointOn,
  polygonPoints,
  RADAR_MAX,
  RADAR_RINGS,
  ringPoints,
  tweenValues,
  valueOnBranch,
} from '../model/radar';

/**
 * The values to draw, moving (#252): out of the center when the chart opens, then gliding to new
 * values (another period), with a spring's small overshoot. Straight to the values when motion
 * is reduced, or when `animate` is false (the editable chart follows the finger).
 */
function useMovingValues(
  values: readonly (number | null | undefined)[],
  animate: boolean,
): readonly (number | null | undefined)[] {
  const reduced = useReducedMotion();
  const moving = animate && !reduced;
  // The values as a key: a new array with the same numbers must not restart the motion.
  const key = values.map((value) => (value == null ? '' : String(value))).join('|');
  const [shown, setShown] = useState<readonly (number | null | undefined)[]>(() =>
    moving ? values.map(() => 0) : values,
  );
  // Where the shape is now, to start the next motion from there.
  const current = useRef<readonly (number | null | undefined)[]>(shown);
  useEffect(() => {
    const target = key.split('|').map((part) => (part === '' ? null : Number(part)));
    if (!moving) {
      // Drawn straight from `values` below; only remember where the shape is.
      current.current = target;
      return;
    }
    const from = current.current;
    const progress = new Animated.Value(0);
    const id = progress.addListener(({ value }) => {
      const next = tweenValues(from, target, value);
      current.current = next;
      setShown(next);
    });
    const spring = Animated.spring(progress, {
      toValue: 1,
      friction: 6,
      tension: 50,
      // Drives SVG points through React state: not on the native driver.
      useNativeDriver: false,
    });
    spring.start();
    return () => {
      spring.stop();
      progress.removeListener(id);
    };
  }, [key, moving]);
  return moving ? shown : values;
}

/**
 * A ring that grows and fades around the selected value, again and again (#252). A plain SVG
 * circle redrawn from state on each frame: an `Animated` SVG element gets `collapsable={false}`,
 * which the web writes to the DOM with a React warning. Only this small component redraws.
 * Nothing under reduced motion.
 */
function Pulse({ x, y, color }: { x: number; y: number; color: string }) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const progress = new Animated.Value(0);
    const id = progress.addListener(({ value }) => setAt(value));
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: 1600, useNativeDriver: false }),
    );
    loop.start();
    return () => {
      loop.stop();
      progress.removeListener(id);
    };
  }, [reduced]);
  if (reduced) return null;
  return <Circle cx={x} cy={y} r={6 + 12 * at} fill={color} opacity={0.45 * (1 - at)} />;
}

/**
 * #360: from 0 to 1 each time another branch is selected, with a spring's overshoot: the chosen
 * label and point grow into place. Redrawn from state like `Pulse`; 1 at once with reduced
 * motion.
 */
function useGrow(selected: number): number {
  const reduced = useReducedMotion();
  const [grow, setGrow] = useState(1);
  useEffect(() => {
    if (reduced) return;
    const progress = new Animated.Value(0);
    const id = progress.addListener(({ value }) => setGrow(value));
    const spring = Animated.spring(progress, {
      toValue: 1,
      friction: 5,
      tension: 80,
      useNativeDriver: false,
    });
    spring.start();
    return () => {
      spring.stop();
      progress.removeListener(id);
    };
  }, [selected, reduced]);
  return reduced ? 1 : grow;
}

/**
 * Tap handler for an SVG group. On the web, react-native-svg turns a truthy `onPress` into
 * `onClick` but also into responder props that a DOM `<g>` does not know, so React logs
 * "Unknown event handler property" once per group. There we pass `onClick` ourselves, with
 * `onPress: null`: null skips the responder props and keeps our `onClick` (see
 * react-native-svg's web/utils/prepare). Native keeps the plain `onPress`.
 */
function pressable(handler: () => void): Pick<GProps, 'onPress'> {
  if (Platform.OS !== 'web') return { onPress: handler };
  const web = { onPress: null, onClick: handler, style: { cursor: 'pointer' } };
  return web as unknown as Pick<GProps, 'onPress'>;
}

type Props = {
  lines: readonly RadarLine[];
  /** Draws the player's own view as a dashed outline (RG-15). */
  showSelf: boolean;
  /** The branch whose details are open, marked on the chart. */
  selected: number;
  onSelect: (index: number) => void;
  /** Width and height in points: 280 on a phone, larger in the desktop layout. */
  size?: number;
  /** False for the small live preview of the rating screen (#128): shapes only, no labels. */
  labels?: boolean;
  /** The shape's colour, a theme colour: the accent the player picked (#300); else the brand's. */
  color?: string;
  /**
   * Makes the tips draggable (#45): a finger on the chart takes the closest branch and moves its
   * value along it, by half points from 1 to 10. Each branch's value is written by its label.
   */
  onChange?: (index: number, value: number) => void;
};

/**
 * The radar chart of the card (US-48): one branch per category, from 0 at the center to 10
 * (RG-12, RG-13). The filled shape is the others' view (RG-14); the dashed one is the player's
 * own (RG-15). A branch under three raters has its label dimmed (RG-16). The numbers are
 * repeated as text in the tiles under the chart (RG-21), so the chart itself is one image
 * for screen readers.
 * <p>
 * #252: on bands like a mown pitch, the shape grows out of the center and glides to new values,
 * each label carries its value, and the selected value pulses. No motion when it is reduced.
 * #254: the shape glows like a neon tube.
 */
export function RadarChart({
  lines,
  showSelf,
  selected,
  onSelect,
  size = 280,
  labels = true,
  color,
  onChange,
}: Props) {
  const { colors } = useTheme();
  const accent = color ?? colors.brand;
  // One gradient per chart: SVG ids are global to the page on the web.
  const gradient = `radar-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const dragging = useRef(-1);
  // Room for two lines by each tip: the category, then its value.
  const FRAME = { size, margin: labels ? Math.round(size * 0.14) : 4 };
  const count = lines.length;
  // The editable chart follows the finger: no motion there.
  const values = useMovingValues(
    lines.map((line) => line.value),
    !onChange,
  );
  const selfValues = useMovingValues(
    lines.map((line) => line.selfValue),
    !onChange,
  );
  const chosen = lines[selected];
  const grow = useGrow(selected);
  // The best ratings, several when tied: a star and the accent on each label, the same for all.
  const bests = bestIndexes(lines);
  if (count < 3) return null; // fewer than three branches would not make a shape

  // The finger, in the drawing's coordinates: the editable chart is drawn at exactly `size`.
  const at = (event: GestureResponderEvent) => ({
    x: event.nativeEvent.locationX,
    y: event.nativeEvent.locationY,
  });
  const onGrant = (event: GestureResponderEvent) => {
    dragging.current = nearestBranch(FRAME, count, at(event));
    onSelect(dragging.current);
    onChange?.(dragging.current, valueOnBranch(FRAME, count, dragging.current, at(event)));
  };
  const onMove = (event: GestureResponderEvent) => {
    if (dragging.current >= 0) {
      onChange?.(dragging.current, valueOnBranch(FRAME, count, dragging.current, at(event)));
    }
  };
  const center = FRAME.size / 2;
  const outline = polygonPoints(FRAME, values);

  const chosenValue = values[selected];
  const marker =
    chosen?.value != null && chosenValue != null
      ? pointOn(FRAME, count, selected, chosenValue)
      : null;

  const chart = (
    <Svg
      width={onChange ? FRAME.size : '100%'}
      height={FRAME.size}
      viewBox={`0 0 ${FRAME.size} ${FRAME.size}`}
      accessibilityRole="image"
      accessibilityLabel="Graphe araignée de tes catégories. Les notes sont détaillées sous le graphe."
    >
      <Defs>
        {/* Brighter at the center, fading to the edge: the shape glows like a stadium light. */}
        <RadialGradient id={gradient} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={accent} stopOpacity={0.6} />
          <Stop offset="1" stopColor={accent} stopOpacity={0.14} />
        </RadialGradient>
      </Defs>
      {/* From the outside in, one band in two lighter: like the stripes of a mown pitch. */}
      {[...RADAR_RINGS].reverse().map((level, band) => (
        <Polygon
          key={level}
          points={ringPoints(FRAME, count, level)}
          fill={band % 2 === 0 ? colors.surface : colors.canvas}
          stroke={colors.line}
          strokeWidth={level === 10 ? 1.5 : 1}
        />
      ))}

      {/* The spokes, from the center to each tip. */}
      {lines.map((line, index) => {
        const tip = pointOn(FRAME, count, index, RADAR_MAX);
        // #360: the selected branch is lit from the center to its tip.
        const lit = labels && index === selected;
        return (
          <Line
            key={`spoke-${line.code}`}
            x1={center}
            y1={center}
            x2={tip.x}
            y2={tip.y}
            stroke={lit ? accent : colors.line}
            strokeOpacity={lit ? 0.3 + 0.4 * Math.min(grow, 1) : 1}
            strokeWidth={lit ? 2 : 1}
          />
        );
      })}

      {/*
        The shape (#254): a neon tube. Two wide, faint strokes make the glow around the edge, then
        the shape filled with the gradient and a crisp edge on top. In the card's accent;
        by default the brand colour, yellow on the dark theme, night blue on the light one.
      */}
      <Polygon
        points={outline}
        fill="none"
        stroke={accent}
        strokeOpacity={0.1}
        strokeWidth={14}
        strokeLinejoin="round"
      />
      <Polygon
        points={outline}
        fill="none"
        stroke={accent}
        strokeOpacity={0.22}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <Polygon
        points={outline}
        fill={`url(#${gradient})`}
        stroke={accent}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* A dot on every value; handles to grab when the chart is editable. */}
      {lines.map((line, index) => {
        const value = values[index];
        if (line.value == null || value == null) return null;
        const dot = pointOn(FRAME, count, index, value);
        // #360: a halo around the strengths, so they stand out on the shape too.
        const strong = labels && !onChange && bests.includes(index);
        return (
          <G key={`dot-${line.code}`}>
            {strong ? <Circle cx={dot.x} cy={dot.y} r={10} fill={accent} opacity={0.22} /> : null}
            <Circle
              cx={dot.x}
              cy={dot.y}
              r={onChange ? 6 : strong ? 5 : 4}
              fill={accent}
              stroke={colors.canvas}
              strokeWidth={2}
            />
          </G>
        );
      })}

      {showSelf ? (
        <Polygon
          points={polygonPoints(FRAME, selfValues)}
          fill="none"
          stroke={colors.self}
          strokeWidth={2.5}
          strokeDasharray="7 5"
          strokeLinejoin="round"
        />
      ) : null}

      {marker && !onChange ? <Pulse x={marker.x} y={marker.y} color={accent} /> : null}
      {marker ? (
        <Circle
          cx={marker.x}
          cy={marker.y}
          r={4 + 3 * grow}
          fill={colors.canvas}
          stroke={accent}
          strokeWidth={3}
        />
      ) : null}

      {(labels ? lines : []).map((line, index) => {
        const spot = labelPoint(FRAME, count, index);
        const active = index === selected;
        const best = bests.includes(index);
        // The branch chosen is told by the ring on its point, so ties keep one colour.
        const lit = active || best;
        // #360: the chosen label grows; up or down over the period, an arrow by the value.
        const scale = active ? 1 + 0.25 * grow : 1;
        const trend = line.shown ? lineTrend(line.change) : 'flat';
        const value = formatRating(line.value);
        const valueSize = 18 * scale;
        return (
          <G key={line.code} {...pressable(() => onSelect(index))}>
            {/* #289: a star before the best category, like on the card. */}
            {best ? (
              <SvgText x={spot.x - 17} y={spot.y} textAnchor="end" fontSize={13} fill={accent}>
                ★
              </SvgText>
            ) : null}
            <SvgText
              x={spot.x}
              y={spot.y}
              textAnchor="middle"
              fontFamily="BarlowCondensed_700Bold"
              fontSize={15 * scale}
              letterSpacing={1}
              fill={lit ? accent : colors['ink-muted']}
              opacity={line.shown || active ? 1 : 0.55}
            >
              {line.short}
            </SvgText>
            {/* The value under the category (#252): the chart reads without the tiles. */}
            <SvgText
              x={spot.x}
              y={spot.y + 18 * scale}
              textAnchor="middle"
              fontFamily="BarlowCondensed_800ExtraBold"
              fontSize={valueSize}
              fill={lit ? accent : colors.ink}
              opacity={line.shown || active ? 1 : 0.55}
            >
              {value}
            </SvgText>
            {trend !== 'flat' ? (
              <SvgText
                // Right of the value: about half a digit's width per character.
                x={spot.x + value.length * valueSize * 0.26 + 3}
                y={spot.y + 18 * scale - valueSize * 0.3}
                textAnchor="start"
                fontSize={10 * scale}
                fill={trend === 'up' ? colors.success : colors.danger}
              >
                {trend === 'up' ? '▲' : '▼'}
              </SvgText>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );

  if (!onChange) return chart;
  // Editable: a layer over the drawing takes the finger (or the mouse) and drags the tips.
  return (
    <View style={{ width: FRAME.size, height: FRAME.size }}>
      {chart}
      <View
        accessibilityLabel="Tire une pointe du graphe pour changer la note de sa catégorie"
        style={{ position: 'absolute', top: 0, left: 0, width: FRAME.size, height: FRAME.size }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={onGrant}
        onResponderMove={onMove}
        onResponderRelease={() => {
          dragging.current = -1;
        }}
      />
    </View>
  );
}
