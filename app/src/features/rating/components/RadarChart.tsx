import { useId, useRef } from 'react';
import { Platform, View, type GestureResponderEvent } from 'react-native';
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

import type { RadarLine } from '../model/myCard';
import { formatRating } from '../model/cardDisplay';
import {
  labelPoint,
  nearestBranch,
  pointOn,
  polygonPoints,
  RADAR_MAX,
  RADAR_RINGS,
  ringPoints,
  valueOnBranch,
} from '../model/radar';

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
  // One gradient per chart: SVG ids are global to the page on the web.
  const gradient = `radar-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const dragging = useRef(-1);
  const FRAME = { size, margin: labels ? Math.round(size * (onChange ? 0.14 : 0.11)) : 4 };
  const count = lines.length;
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

  const chosen = lines[selected];
  const marker = chosen?.value != null ? pointOn(FRAME, count, selected, chosen.value) : null;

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
          <Stop offset="0" stopColor={colors.brand} stopOpacity={0.5} />
          <Stop offset="1" stopColor={colors.brand} stopOpacity={0.12} />
        </RadialGradient>
      </Defs>
      {[...RADAR_RINGS].reverse().map((level) => (
        <Polygon
          key={level}
          points={ringPoints(FRAME, count, level)}
          fill={level === 10 ? colors.surface : 'none'}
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

      {/* A soft halo under the outline, then the shape filled with the gradient. */}
      <Polygon
        points={polygonPoints(
          FRAME,
          lines.map((line) => line.value),
        )}
        fill="none"
        stroke={colors.brand}
        strokeOpacity={0.18}
        strokeWidth={10}
        strokeLinejoin="round"
      />
      <Polygon
        points={polygonPoints(
          FRAME,
          lines.map((line) => line.value),
        )}
        fill={`url(#${gradient})`}
        stroke={colors.brand}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* A dot on every value; handles to grab when the chart is editable. */}
      {lines.map((line, index) => {
        if (line.value == null) return null;
        const dot = pointOn(FRAME, count, index, line.value);
        return (
          <Circle
            key={`dot-${line.code}`}
            cx={dot.x}
            cy={dot.y}
            r={onChange ? 6 : 3.5}
            fill={onChange ? colors.brand : colors.canvas}
            stroke={onChange ? colors.canvas : colors.brand}
            strokeWidth={onChange ? 2.5 : 2}
          />
        );
      })}

      {showSelf ? (
        <Polygon
          points={polygonPoints(
            FRAME,
            lines.map((line) => line.selfValue),
          )}
          fill="none"
          stroke={colors.self}
          strokeWidth={2.5}
          strokeDasharray="7 5"
          strokeLinejoin="round"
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
              y={spot.y + (onChange ? 0 : 6)}
              textAnchor="middle"
              fontFamily="BarlowCondensed_700Bold"
              fontSize={17}
              fill={active ? colors.brand : colors['ink-muted']}
              opacity={line.shown || active ? 1 : 0.55}
            >
              {line.short}
            </SvgText>
            {onChange ? (
              <SvgText
                x={spot.x}
                y={spot.y + 17}
                textAnchor="middle"
                fontFamily="BarlowCondensed_800ExtraBold"
                fontSize={16}
                fill={colors.ink}
              >
                {formatRating(line.value)}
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
