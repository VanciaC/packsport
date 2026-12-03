import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, type GProps, Line, Polygon, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { useReducedMotion } from '@/shared/ui';

import type { RadarLine } from '../model/myCard';
import { formatRating } from '../model/cardDisplay';
import {
  facets,
  labelPoint,
  nearestBranch,
  pointOn,
  polygonPoints,
  RADAR_MAX,
  RADAR_RINGS,
  ringPoints,
  tweenValues,
  valueOnBranch,
  walls,
} from '../model/radar';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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

/** A ring that grows and fades around the selected value, again and again (#252). */
function usePulse(active: boolean) {
  const reduced = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active || reduced) return;
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [active, reduced, pulse]);
  return active && !reduced ? pulse : null;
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
 * #254: the shape stands in relief, a yellow stone cut in facets and lit from the top left, with
 * the side of its slab and a soft shadow on the pitch.
 */
export function RadarChart({
  lines,
  showSelf,
  selected,
  onSelect,
  size = 280,
  labels = true,
  onChange,
}: Props) {
  const { colors } = useTheme();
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
  const pulse = usePulse(chosen?.value != null && !onChange);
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
  // How thick the stone is: a few points, more on a larger chart.
  const depth = Math.max(3, Math.round(FRAME.size * 0.025));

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
        return (
          <Line
            key={`spoke-${line.code}`}
            x1={center}
            y1={center}
            x2={tip.x}
            y2={tip.y}
            stroke={colors.line}
            strokeWidth={1}
          />
        );
      })}

      {/*
        The shape in relief (#254): a yellow stone cut in facets, standing on the pitch. Its
        shadow first, soft (the same outline twice, lower and fainter), then the side of the
        slab, then the facets, each shaded by how it faces the light (top left). The yellow and
        its shade are the card's, the same in both themes.
      */}
      <G transform={`translate(0 ${depth * 2})`}>
        <Polygon points={outline} fill={colors['on-highlight']} opacity={0.14} />
      </G>
      <G transform={`translate(0 ${depth * 1.3})`}>
        <Polygon points={outline} fill={colors['on-highlight']} opacity={0.2} />
      </G>
      {walls(FRAME, values, depth).map((side, index) => (
        <G key={`side-${index}`}>
          <Polygon points={side.points} fill={colors.highlight} />
          <Polygon
            points={side.points}
            fill={colors['on-highlight']}
            opacity={0.65 - side.light * 0.5}
          />
        </G>
      ))}
      {facets(FRAME, values).map((face, index) => (
        <G key={`face-${index}`}>
          <Polygon
            points={face.points}
            fill={colors.highlight}
            stroke={colors.highlight}
            strokeWidth={0.5}
          />
          <Polygon
            points={face.points}
            fill={colors['on-highlight']}
            opacity={(1 - face.light) * 0.45}
          />
        </G>
      ))}
      {/* The ridges, from the top to each value, and a bright edge: crisp like a cut stone. */}
      {values.map((value, index) => {
        const tip = pointOn(FRAME, count, index, value ?? 0);
        return (
          <Line
            key={`ridge-${lines[index]?.code ?? index}`}
            x1={center}
            y1={center}
            x2={tip.x}
            y2={tip.y}
            stroke={colors['on-highlight']}
            strokeOpacity={0.22}
            strokeWidth={1}
          />
        );
      })}
      <Polygon
        points={outline}
        fill="none"
        stroke={colors.highlight}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* A dot on every value; handles to grab when the chart is editable. */}
      {lines.map((line, index) => {
        const value = values[index];
        if (line.value == null || value == null) return null;
        const dot = pointOn(FRAME, count, index, value);
        return (
          <Circle
            key={`dot-${line.code}`}
            cx={dot.x}
            cy={dot.y}
            r={onChange ? 6 : 4.5}
            fill={colors.brand}
            stroke={colors.canvas}
            strokeWidth={onChange ? 2.5 : 2}
          />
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

      {marker && pulse ? (
        <AnimatedCircle
          cx={marker.x}
          cy={marker.y}
          r={pulse.interpolate({ inputRange: [0, 1], outputRange: [6, 20] })}
          fill={colors.brand}
          opacity={pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] })}
        />
      ) : null}
      {marker ? (
        <Circle
          cx={marker.x}
          cy={marker.y}
          r={6}
          fill={colors.canvas}
          stroke={colors.brand}
          strokeWidth={3}
        />
      ) : null}

      {(labels ? lines : []).map((line, index) => {
        const spot = labelPoint(FRAME, count, index);
        const active = index === selected;
        return (
          <G key={line.code} {...pressable(() => onSelect(index))}>
            <SvgText
              x={spot.x}
              y={spot.y}
              textAnchor="middle"
              fontFamily="BarlowCondensed_700Bold"
              fontSize={15}
              letterSpacing={1}
              fill={active ? colors.brand : colors['ink-muted']}
              opacity={line.shown || active ? 1 : 0.55}
            >
              {line.short}
            </SvgText>
            {/* The value under the category (#252): the chart reads without the tiles. */}
            <SvgText
              x={spot.x}
              y={spot.y + 18}
              textAnchor="middle"
              fontFamily="BarlowCondensed_800ExtraBold"
              fontSize={18}
              fill={active ? colors.brand : colors.ink}
              opacity={line.shown || active ? 1 : 0.55}
            >
              {formatRating(line.value)}
            </SvgText>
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
