import { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import type { Badge } from '../model/badges';
import {
  BLADES,
  BOX,
  CRESTS,
  feathers,
  GEMS,
  ornaments,
  star,
  stars,
  viewBox,
} from '../model/emblem';
import { BadgeIcon } from './badgeIcons';
import { familyColors, holo, svgId } from './tierColors';

/** The crest made smaller around its middle. */
const inset = (scale: number) => `translate(${50 - 50 * scale} ${56 - 56 * scale}) scale(${scale})`;

/** Where the picture sits, in the crest's units. */
const PICTURE = { x: 50, y: 57 } as const;

/** The height an emblem takes for a crest of this width, ornaments included. */
export const emblemHeight = (size: number) => (size * BOX.height) / 100;

/**
 * A badge's emblem (#316): a crest whose shape is its family's, in the metal of its level. Each
 * level adds to the one before: the family's colour from gold, wings from platinum, gems from
 * diamond, three stars for a legend. A feat is made of light: a holographic edge around a night,
 * blades behind it and bigger stars. A badge with one level is night blue with a yellow edge, told
 * apart from the metals at a glance. While locked, the crest in a dashed outline; a secret one
 * shows "?". Nothing is ever drawn over the picture.
 *
 * `size` is the width of the crest; the ornaments stand around it, in a box every emblem shares.
 */
export function BadgeEmblem({ badge, size = 60 }: { badge: Badge; size?: number }) {
  const { colors } = useTheme();
  const id = useId();
  const unlocked = badge.level > 0;
  const tier = unlocked ? badge.tier : null;
  const single = unlocked && !tier;
  const mythic = tier === 'MYTHIC';
  const crest = CRESTS[badge.family];
  const adds = ornaments(tier);
  const { x, y } = viewBox(tier);
  const night = colors['on-highlight'];
  const family = familyColors(colors, badge.family);
  const light = holo(colors);
  const steel = tier && !mythic ? metalOf(tier) : null;
  const ref = (name: string) => `url(#${svgId(id, name)})`;
  const unit = size / 100;
  const picture = (mythic ? 36 : 31) * unit;

  function metalOf(level: Exclude<NonNullable<Badge['tier']>, 'MYTHIC'>) {
    const name = level.toLowerCase() as Lowercase<typeof level>;
    return [colors[`${name}-hi`], colors[name], colors[`${name}-deep`]] as const;
  }

  const edge = mythic ? ref('holo') : steel ? ref('metal') : colors.highlight;
  const inside = mythic
    ? ref('night')
    : single
      ? night
      : adds.coloured
        ? ref('family')
        : steel
          ? steel[2]
          : undefined;
  const pictureColor = mythic
    ? colors['on-mythic']
    : single
      ? colors.highlight
      : adds.coloured
        ? family.hi
        : steel
          ? steel[0]
          : colors['ink-muted'];

  return (
    <View accessible={false} style={{ width: BOX.width * unit, height: BOX.height * unit }}>
      <Svg
        width={BOX.width * unit}
        height={BOX.height * unit}
        viewBox={`${x} ${y} ${BOX.width} ${BOX.height}`}
      >
        <Defs>
          {steel ? <Shade id={svgId(id, 'metal')} colors={steel} /> : null}
          {adds.coloured ? (
            <Shade id={svgId(id, 'family')} colors={[family.hi, family.base, family.lo]} />
          ) : null}
          {mythic ? (
            <>
              <Shade id={svgId(id, 'holo')} colors={[...light, light[0]!]} />
              <Shade
                id={svgId(id, 'night')}
                colors={[
                  colors['mythic-night-hi'],
                  colors['mythic-night'],
                  colors['mythic-night-lo'],
                ]}
              />
            </>
          ) : null}
          <ClipPath id={svgId(id, 'crest')}>
            <Path d={crest} />
          </ClipPath>
        </Defs>

        {adds.feathers > 0
          ? ['translate(8 58)', 'translate(92 58) scale(-1 1)'].map((side) => (
              <G key={side} transform={side}>
                {feathers(adds.feathers).map((feather) => (
                  <Path key={feather} d={feather} fill={edge} stroke={night} strokeWidth={1.5} />
                ))}
              </G>
            ))
          : null}
        {adds.blades
          ? BLADES.map(({ angle, length }, index) => (
              // A light side and a shaded one: the blade has a ridge, like the crest.
              <G key={angle} transform={`translate(50 56) rotate(${angle})`}>
                <Path d={`M0 ${-length}L-17 -28H0Z`} fill={light[index % light.length]} />
                <Path d={`M0 ${-length}L17 -28H0Z`} fill={light[index % light.length]} />
                <Path
                  d={`M0 ${-length}L17 -28H0Z`}
                  fill={colors['mythic-night-hi']}
                  fillOpacity={0.36}
                />
                <Path
                  d={`M-17 -28L0 ${-length}L17 -28`}
                  fill="none"
                  stroke={night}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </G>
            ))
          : null}

        {unlocked ? (
          <>
            {/* The crest stands off what is under it. */}
            <Path d={crest} transform="translate(0 5)" fill={night} fillOpacity={0.6} />
            <Path d={crest} fill={edge} stroke={night} strokeWidth={3} />
            <Path d={crest} transform={inset(0.82)} fill={inside} stroke={night} strokeWidth={2} />
            {/* A clean ridge: the light comes from the left. */}
            <G clipPath={ref('crest')}>
              <Rect x={50} y={-5} width={60} height={125} fill={night} fillOpacity={0.24} />
              <Rect
                x={-10}
                y={-5}
                width={60}
                height={125}
                fill={colors['on-mythic']}
                fillOpacity={0.1}
              />
            </G>
            {mythic ? (
              <Path
                d={crest}
                transform={inset(0.72)}
                fill="none"
                stroke={edge}
                strokeWidth={2}
                strokeOpacity={0.8}
              />
            ) : null}
            {adds.coloured && !mythic ? (
              // The picture reads on the night, whatever the family's colour.
              <Path d="M50 32 a25 25 0 1 0 0.01 0 Z" fill={night} fillOpacity={0.9} />
            ) : null}
          </>
        ) : (
          <Path
            d={crest}
            fill={colors.raised}
            stroke={badge.tier === 'MYTHIC' ? colors.mythic : colors.line}
            strokeWidth={3}
            strokeDasharray="7 6"
          />
        )}

        {adds.gems
          ? GEMS.map((gem) => (
              <Path key={gem} d={gem} fill={family.hi} stroke={night} strokeWidth={1.5} />
            ))
          : null}
        {adds.stars
          ? stars(mythic).map(({ x: left, y: top, r, angle }, index) => {
              const { outline, lit } = star(r);
              return (
                <G key={left} transform={`translate(${left} ${top}) rotate(${angle})`}>
                  <Path
                    d={outline}
                    fill={mythic ? light[index] : family.hi}
                    stroke={night}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                  <Path d={lit} fill={mythic ? colors['on-mythic'] : family.base} />
                </G>
              );
            })
          : null}
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: (PICTURE.x - x) * unit - picture / 2,
          top: (PICTURE.y - y) * unit - picture / 2,
          width: picture,
          height: picture,
        }}
        className="items-center justify-center"
      >
        {badge.secret && !unlocked ? (
          <Text
            className="font-display text-ink-muted"
            style={{ fontSize: size * 0.42, lineHeight: size * 0.5, width: size * 0.5 }}
            numberOfLines={1}
          >
            ?
          </Text>
        ) : (
          <BadgeIcon badge={badge} size={picture} strokeWidth={2.2} color={pictureColor} />
        )}
      </View>
    </View>
  );
}

/** A gradient from the top left to the bottom right, its colours evenly spread. */
function Shade({ id, colors }: { id: string; colors: readonly string[] }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      {colors.map((color, index) => (
        <Stop key={index} offset={index / (colors.length - 1)} stopColor={color} />
      ))}
    </LinearGradient>
  );
}
