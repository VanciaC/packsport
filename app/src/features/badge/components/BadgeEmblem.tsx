import { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import type { Badge } from '../model/badges';
import { BadgeIcon } from './badgeIcons';
import { metal, svgId } from './tierColors';

/** A crest, point down, in a 100 × 112 box: the shape of every badge with levels. */
const SHIELD = 'M50 3 L94 17 V52 C94 80 74 99 50 109 C26 99 6 80 6 52 V17 Z';
/** The same crest, smaller: the engraved line inside the metal. */
const SHIELD_INNER = 'M50 12 L86 23.5 V52 C86 75 70 91 50 99.5 C30 91 14 75 14 52 V23.5 Z';
/** The legend's crown, above the crest. */
const CROWN = 'M30 2 L38 12 L50 0 L62 12 L70 2 L67 18 H33 Z';

/**
 * A badge's emblem (#56). A badge with levels is a crest in its metal, shaded like the real
 * thing, from bronze to legend (crowned); a badge with one level is a round medal, yellow ringed
 * on night blue, so the two kinds never look alike. While locked, the same shape in a dashed
 * outline; a secret one shows "?".
 */
export function BadgeEmblem({ badge, size = 64 }: { badge: Badge; size?: number }) {
  const { colors } = useTheme();
  const id = useId();
  const unlocked = badge.level > 0;
  const iconSize = size * 0.4;
  const hiddenSecret = badge.secret && !unlocked;

  if (badge.levels > 1) {
    const height = size * 1.12;
    const steel = badge.tier && unlocked ? metal(colors, badge.tier) : null;
    const fill = svgId(id, 'fill');
    const shine = svgId(id, 'shine');
    const legend = unlocked && badge.tier === 'LEGEND';
    return (
      <View accessible={false} style={{ width: size, height: height + (legend ? size * 0.12 : 0) }}>
        <Svg
          width={size}
          height={height + (legend ? size * 0.12 : 0)}
          viewBox={legend ? '0 -12 100 124' : '0 0 100 112'}
        >
          <Defs>
            {steel ? (
              <>
                <LinearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={steel.hi} />
                  <Stop offset="0.55" stopColor={steel.base} />
                  <Stop offset="1" stopColor={steel.lo} />
                </LinearGradient>
                <LinearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={steel.hi} stopOpacity={0.9} />
                  <Stop offset="0.5" stopColor={steel.hi} stopOpacity={0} />
                </LinearGradient>
              </>
            ) : null}
          </Defs>
          {legend ? (
            <Path
              d={CROWN}
              transform="translate(0 -12)"
              fill={colors.gold}
              stroke={colors['on-highlight']}
              strokeOpacity={0.5}
              strokeWidth={2}
            />
          ) : null}
          {steel ? (
            <>
              {/* The crest stands off the plate: its shadow just under it. */}
              <Path
                d={SHIELD}
                transform="translate(0 3)"
                fill={colors['on-highlight']}
                fillOpacity={0.35}
              />
              <Path
                d={SHIELD}
                fill={`url(#${fill})`}
                stroke={legend ? colors.gold : colors['on-highlight']}
                strokeOpacity={legend ? 1 : 0.55}
                strokeWidth={legend ? 5 : 3.5}
              />
              <Path d={SHIELD} fill={`url(#${shine})`} />
              {/* A bevel catching the light along the top edge. */}
              <Path
                d="M11 19.5 L50 7 L89 19.5"
                fill="none"
                stroke={steel.hi}
                strokeOpacity={0.95}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <Path
                d={SHIELD_INNER}
                fill="none"
                stroke={colors['on-highlight']}
                strokeOpacity={0.25}
                strokeWidth={2}
              />
            </>
          ) : (
            <Path
              d={SHIELD}
              fill={colors.raised}
              stroke={colors.line}
              strokeWidth={3}
              strokeDasharray="7 6"
            />
          )}
        </Svg>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, top: legend ? size * 0.12 : 0, height }}
          className="items-center justify-center"
        >
          <View style={{ marginTop: -size * 0.06 }}>
            <BadgeIcon
              badge={badge}
              size={iconSize}
              strokeWidth={2.4}
              color={steel ? colors['on-highlight'] : colors['ink-muted']}
            />
          </View>
        </View>
      </View>
    );
  }

  // One level: a round medal, night blue with a yellow ring and a yellow picture.
  return (
    <View accessible={false} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {unlocked ? (
          <>
            <Circle cx={50} cy={53} r={46} fill={colors['on-highlight']} fillOpacity={0.4} />
            <Circle cx={50} cy={50} r={46} fill={colors['on-highlight']} />
            <Circle cx={50} cy={50} r={44} fill="none" stroke={colors.highlight} strokeWidth={6} />
            <Circle
              cx={50}
              cy={50}
              r={34}
              fill="none"
              stroke={colors.highlight}
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeDasharray="3 4"
            />
          </>
        ) : (
          <Circle
            cx={50}
            cy={50}
            r={45}
            fill={colors.raised}
            stroke={colors.line}
            strokeWidth={3}
            strokeDasharray="7 6"
          />
        )}
      </Svg>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', inset: 0 }}
        className="items-center justify-center"
      >
        {hiddenSecret ? (
          <Text
            className="font-display text-ink-muted"
            style={{ fontSize: size * 0.42, lineHeight: size * 0.5 }}
          >
            ?
          </Text>
        ) : (
          <BadgeIcon
            badge={badge}
            size={iconSize}
            strokeWidth={2.2}
            color={unlocked ? colors.highlight : colors['ink-muted']}
          />
        )}
      </View>
    </View>
  );
}
