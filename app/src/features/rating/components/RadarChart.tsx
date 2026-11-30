import { Platform } from 'react-native';
import Svg, { Circle, G, type GProps, Polygon, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import type { RadarLine } from '../model/myCard';
import { labelPoint, pointOn, polygonPoints, RADAR_RINGS, ringPoints } from '../model/radar';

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
}: Props) {
  const { colors } = useTheme();
  const FRAME = { size, margin: labels ? Math.round(size * 0.11) : 4 };
  const count = lines.length;
  if (count < 3) return null; // fewer than three branches would not make a shape

  const chosen = lines[selected];
  const marker = chosen?.value != null ? pointOn(FRAME, count, selected, chosen.value) : null;

  return (
    <Svg
      width="100%"
      height={FRAME.size}
      viewBox={`0 0 ${FRAME.size} ${FRAME.size}`}
      accessibilityRole="image"
      accessibilityLabel="Graphe araignée de tes catégories. Les notes sont détaillées sous le graphe."
    >
      {[...RADAR_RINGS].reverse().map((level) => (
        <Polygon
          key={level}
          points={ringPoints(FRAME, count, level)}
          fill={level === 10 ? colors.surface : 'none'}
          stroke={colors.line}
          strokeWidth={level === 10 ? 1.5 : 1}
        />
      ))}

      <Polygon
        points={polygonPoints(
          FRAME,
          lines.map((line) => line.value),
        )}
        fill={colors.brand}
        fillOpacity={0.22}
        stroke={colors.brand}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />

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
        const at = labelPoint(FRAME, count, index);
        const active = index === selected;
        return (
          <G key={line.code} {...pressable(() => onSelect(index))}>
            <SvgText
              x={at.x}
              y={at.y + 6}
              textAnchor="middle"
              fontFamily="BarlowCondensed_700Bold"
              fontSize={17}
              fill={active ? colors.brand : colors['ink-muted']}
              opacity={line.shown || active ? 1 : 0.55}
            >
              {line.short}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}
