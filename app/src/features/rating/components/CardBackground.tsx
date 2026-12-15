import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import type { CardBackgroundLook, CardPattern } from '../model/cardSkin';

/** The drawing's own size: it covers the card, whatever the card's. */
const WIDTH = 360;
const HEIGHT = 620;

const steps = (count: number) => Array.from({ length: count }, (_, index) => index);

/**
 * The picture printed on a card (#300), under everything written on it. Drawn solid, then faded
 * as a whole: shapes that overlap never add up, so the contrast measured on the skin holds.
 */
export function CardBackground({ look, radius }: { look: CardBackgroundLook; radius: number }) {
  const { colors } = useTheme();
  const id = `card-aurora${useId().replace(/\W/g, '')}`;
  if (!look.pattern) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        borderRadius: radius,
        opacity: look.opacity,
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <Drawing
          pattern={look.pattern}
          inks={look.tokens.map((token) => colors[token])}
          gradient={id}
        />
      </Svg>
    </View>
  );
}

function Drawing({
  pattern,
  inks,
  gradient,
}: {
  pattern: CardPattern;
  inks: string[];
  gradient: string;
}) {
  const ink = inks[0]!;
  switch (pattern) {
    case 'pitch':
      // Seen from above: the halfway line, the centre circle and both boxes. The touchlines stay
      // off the card, where they would run through the ratings.
      return (
        <G stroke={ink} strokeWidth={4} fill="none">
          <Line x1={0} y1={22} x2={WIDTH} y2={22} />
          <Line x1={0} y1={598} x2={WIDTH} y2={598} />
          <Line x1={0} y1={310} x2={WIDTH} y2={310} />
          <Circle cx={180} cy={310} r={62} />
          <Circle cx={180} cy={310} r={4} fill={ink} />
          <Rect x={90} y={22} width={180} height={88} />
          <Rect x={135} y={22} width={90} height={36} />
          <Path d="M146 110 A40 40 0 0 0 214 110" />
          <Rect x={90} y={510} width={180} height={88} />
          <Rect x={135} y={562} width={90} height={36} />
          <Path d="M146 510 A40 40 0 0 1 214 510" />
        </G>
      );
    case 'net':
      return (
        <G stroke={ink} strokeWidth={2.5}>
          {steps(36).map((index) => (
            <G key={index}>
              <Line x1={index * 28 - 620} y1={0} x2={index * 28} y2={HEIGHT} />
              <Line x1={index * 28} y1={0} x2={index * 28 - 620} y2={HEIGHT} />
            </G>
          ))}
        </G>
      );
    case 'floodlights':
      return (
        <G fill={ink}>
          <Path d="M-10 -10 L120 620 L330 620 Z" />
          <Path d="M370 -10 L240 620 L30 620 Z" />
        </G>
      );
    case 'jersey':
      return (
        <G fill={ink}>
          {steps(5).map((index) => (
            <Rect key={index} x={index * 80 + 4} y={0} width={32} height={HEIGHT} />
          ))}
        </G>
      );
    case 'checkers':
      return (
        <G fill={ink}>
          {steps(14 * 8)
            .filter((index) => (Math.floor(index / 8) + (index % 8)) % 2 === 0)
            .map((index) => (
              <Rect
                key={index}
                x={(index % 8) * 45}
                y={Math.floor(index / 8) * 45}
                width={45}
                height={45}
              />
            ))}
        </G>
      );
    case 'confetti':
      // Scattered by multiples that never line up: the same on every card and every render.
      return (
        <G>
          {steps(70).map((index) => {
            const x = (index * 137) % WIDTH;
            const y = (index * 223) % HEIGHT;
            return (
              <Rect
                key={index}
                x={x}
                y={y}
                width={index % 3 === 0 ? 14 : 9}
                height={index % 2 === 0 ? 6 : 10}
                rx={2}
                fill={inks[index % inks.length]}
                transform={`rotate(${(index * 47) % 180} ${x} ${y})`}
              />
            );
          })}
        </G>
      );
    case 'aurora':
      return (
        <>
          <Defs>
            <LinearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
              {inks.map((color, index) => (
                <Stop key={color} offset={index / (inks.length - 1)} stopColor={color} />
              ))}
            </LinearGradient>
          </Defs>
          <G fill={`url(#${gradient})`}>
            <Path d="M0 60 C120 0 200 170 360 70 V230 C220 330 130 150 0 240 Z" />
            <Path d="M0 330 C110 260 230 430 360 320 V420 C230 520 120 360 0 440 Z" />
            <Path d="M0 530 C130 470 220 600 360 520 V620 H0 Z" />
          </G>
        </>
      );
  }
}
