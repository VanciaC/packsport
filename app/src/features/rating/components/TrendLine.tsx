import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

const PAD = 8;

/**
 * Ratings oldest to latest as a line (US-18, US-31): one dot per match, the latest one in the
 * card's yellow, the average dashed. The scale fits the ratings with half a point around, so a
 * change of 0.3 shows; on 0 to 10, close ratings would draw a flat line. Needs two points.
 */
export function TrendLine({ points, height = 72 }: { points: readonly number[]; height?: number }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const low = Math.min(...points) - 0.5;
  const high = Math.max(...points) + 0.5;
  const average = points.reduce((sum, point) => sum + point, 0) / points.length;
  const last = points.length - 1;
  const x = (index: number) => PAD + (index * (width - 2 * PAD)) / Math.max(1, last);
  const y = (value: number) => PAD + ((high - value) * (height - 2 * PAD)) / (high - low);

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && points.length > 1 ? (
        <Svg width={width} height={height}>
          <Line
            x1={PAD}
            x2={width - PAD}
            y1={y(average)}
            y2={y(average)}
            stroke={colors.line}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          <Polyline
            points={points.map((point, index) => `${x(index)},${y(point)}`).join(' ')}
            fill="none"
            stroke={colors['ink-muted']}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((point, index) => (
            <Circle
              key={index}
              cx={x(index)}
              cy={y(point)}
              r={index === last ? 6 : 3.5}
              fill={index === last ? colors.highlight : colors.surface}
              stroke={index === last ? colors.highlight : colors['ink-muted']}
              strokeWidth={2}
            />
          ))}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}
