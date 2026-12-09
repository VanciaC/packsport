import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import { shortDate } from '../model/cardPeriod';
import { dateTickIndices, progressScale, type ProgressPoint } from '../model/progress';

/** One line of the chart: a metric, its colour, and whether it leads (drawn thicker, on top). */
export type ChartSeries = { key: string; color: string; focused: boolean };

const LEFT = 28; // room for the scale's numbers
const RIGHT = 10;
const TOP = 10;
const BOTTOM = 24; // room for the dates
// One date label ("30 sept.") and the space around it. The first and last labels are anchored
// to their edge, not centred: 64 let the first one touch the second on a phone.
const DATE_WIDTH = 84;

/**
 * The progress chart (US-31): one line per metric picked in the legend, over the matches oldest
 * first, the scale on the left (whole points) and the dates under it, as many as fit. A value
 * hidden under 3 raters is skipped. Tapping anywhere above a match selects it: a guide line and
 * bigger dots show where it is, and the panel shows its values.
 */
export function ProgressChart({
  points,
  series,
  selected,
  onSelect,
  height = 180,
}: {
  points: readonly ProgressPoint[];
  series: readonly ChartSeries[];
  selected: number;
  onSelect: (index: number) => void;
  height?: number;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const shown = series.flatMap((line) =>
    points.flatMap((point) => {
      const value = point.values[line.key];
      return value == null ? [] : [value];
    }),
  );
  const scale = progressScale(shown);
  const last = points.length - 1;
  const plotWidth = Math.max(0, width - LEFT - RIGHT);
  const x = (index: number) =>
    last === 0 ? LEFT + plotWidth / 2 : LEFT + (index * plotWidth) / last;
  const y = (value: number) =>
    TOP + ((scale.high - value) * (height - TOP - BOTTOM)) / (scale.high - scale.low);
  const dates = dateTickIndices(points.length, Math.floor(plotWidth / DATE_WIDTH));
  // The leading line last, so it is drawn over the others.
  const ordered = [...series].sort((a, b) => Number(a.focused) - Number(b.focused));

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && points.length > 0 ? (
        <>
          <Svg width={width} height={height}>
            {scale.ticks.map((tick) => (
              <Line
                key={`grid-${tick}`}
                x1={LEFT}
                x2={width - RIGHT}
                y1={y(tick)}
                y2={y(tick)}
                stroke={colors.line}
                strokeWidth={1}
                strokeDasharray={tick === scale.low ? undefined : '3 5'}
              />
            ))}
            {scale.ticks.map((tick) => (
              <SvgText
                key={`tick-${tick}`}
                x={LEFT - 8}
                y={y(tick) + 4}
                fontSize={11}
                fontWeight="600"
                fill={colors['ink-muted']}
                textAnchor="end"
              >
                {tick}
              </SvgText>
            ))}
            {dates.map((index) => (
              <SvgText
                key={`date-${index}`}
                x={x(index)}
                y={height - 6}
                fontSize={11}
                fontWeight={index === selected ? '700' : '500'}
                fill={index === selected ? colors.ink : colors['ink-muted']}
                textAnchor={
                  points.length === 1
                    ? 'middle'
                    : index === 0
                      ? 'start'
                      : index === last
                        ? 'end'
                        : 'middle'
                }
              >
                {shortDate(points[index]!.playedAt)}
              </SvgText>
            ))}
            {selected >= 0 && selected <= last ? (
              <Line
                x1={x(selected)}
                x2={x(selected)}
                y1={TOP}
                y2={height - BOTTOM}
                stroke={colors['ink-muted']}
                strokeWidth={1}
              />
            ) : null}
            {ordered.map((line) => {
              const dots = points.flatMap((point, index) => {
                const value = point.values[line.key];
                return value == null ? [] : [{ index, value }];
              });
              return (
                <SeriesLine
                  key={line.key}
                  dots={dots}
                  color={line.color}
                  focused={line.focused}
                  selected={selected}
                  surface={colors.surface}
                  x={x}
                  y={y}
                />
              );
            })}
          </Svg>
          {/* One tap zone per match over the whole height: easier to hit than a dot. */}
          <View className="absolute inset-0 flex-row" style={{ left: LEFT - 8, right: RIGHT - 8 }}>
            {points.map((point, index) => (
              <Pressable
                key={point.playedAt}
                accessibilityRole="button"
                accessibilityLabel={`Match du ${shortDate(point.playedAt)}`}
                accessibilityState={{ selected: index === selected }}
                onPress={() => onSelect(index)}
                className="flex-1"
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** One metric's line and dots; the selected match's dot bigger. */
function SeriesLine({
  dots,
  color,
  focused,
  selected,
  surface,
  x,
  y,
}: {
  dots: { index: number; value: number }[];
  color: string;
  focused: boolean;
  selected: number;
  surface: string;
  x: (index: number) => number;
  y: (value: number) => number;
}) {
  return (
    <>
      {dots.length > 1 ? (
        <Polyline
          points={dots.map((dot) => `${x(dot.index)},${y(dot.value)}`).join(' ')}
          fill="none"
          stroke={color}
          strokeWidth={focused ? 3 : 2}
          strokeOpacity={focused ? 1 : 0.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ) : null}
      {dots.map((dot) => (
        <Circle
          key={dot.index}
          cx={x(dot.index)}
          cy={y(dot.value)}
          r={dot.index === selected ? 5.5 : focused ? 3.5 : 2.5}
          fill={dot.index === selected ? color : surface}
          stroke={color}
          strokeWidth={2}
        />
      ))}
    </>
  );
}
