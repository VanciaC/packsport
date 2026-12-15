import { Lock } from 'lucide-react-native';
import { useEffect, useId, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { NATIVE_DRIVER, usePressScale, useReducedMotion } from '@/shared/ui';

import {
  levelText,
  progressRatio,
  progressText,
  isMythic,
  rarityShort,
  TIERS,
  TIER_LABELS,
  type Badge,
} from '../model/badges';
import { BadgeEmblem } from './BadgeEmblem';
import { Brushed, Facets, MythicPlate, Shine, Sparkles, usePulse } from './BadgeEffects';
import { metal, svgId } from './tierColors';

const RADIUS = 18;

/** Every tile has this height, in px, whatever its title or level: the grid stays even. */
export const TILE_HEIGHT = 224;

/** The width of the crest on a tile, in px: its wings and stars stand around it. */
const CREST = 66;

/**
 * One badge of the showcase (#56), a tile of the grid that opens its details.
 * - A badge with levels, once unlocked, is a plate in its metal from edge to edge, its crest on
 *   it, the level's name and six notches, as many filled as levels reached. Each level is finer
 *   than the one before: brushed from silver, a sweep of light and a halo from gold, sparkles
 *   from platinum, cut corners from diamond, and for the legend a gold rim and a breathing aura.
 * - A feat (#316), once reached, is a night in a holographic edge, and says how rare it is.
 * - A badge with one level, once unlocked, stays night blue with a yellow edge: told apart from
 *   the metals at a glance.
 * - Locked, it is dimmed with a padlock, and says how far along I am.
 */
export function BadgeTile({ badge, onOpen }: { badge: Badge; onOpen: (badge: Badge) => void }) {
  const { colors } = useTheme();
  const id = useId();
  const press = usePressScale(0.96);
  const unlocked = badge.level > 0;
  const steel = unlocked && badge.tier && !isMythic(badge) ? metal(colors, badge.tier) : null;
  const ratio = progressRatio(badge);
  const progress = progressText(badge);
  const plate = svgId(id, 'plate');
  const mythic = unlocked && isMythic(badge);
  const ink = mythic
    ? 'text-on-mythic'
    : steel
      ? 'text-on-highlight'
      : unlocked
        ? 'text-ink'
        : 'text-ink-muted';
  // 0 for bronze up to 5 for legend: what the plate gets on top of the metal.
  const rank = steel && badge.tier ? TIERS.indexOf(badge.tier) : -1;
  const legend = rank === 5;
  const pulse = usePulse();
  // From gold, a halo of the metal's own colour around the plate; the legend's breathes.
  const halo = mythic
    ? `0 6px 24px ${colors.mythic}80`
    : steel && rank >= 2
      ? `0 6px ${10 + rank * 5}px ${legend ? colors.legend : steel.base}${rank >= 4 ? '99' : '66'}`
      : steel
        ? `0 3px 8px ${colors['on-highlight']}40`
        : unlocked
          ? `0 0 14px ${colors.highlight}33`
          : undefined;

  return (
    <Animated.View style={[press.style, { height: TILE_HEIGHT }]}>
      {legend || mythic ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: -3,
            borderRadius: RADIUS + 3,
            opacity: pulse,
            boxShadow: mythic
              ? `0 0 30px 5px ${colors.mythic}, 0 0 12px ${colors['mythic-hi']}`
              : `0 0 26px 4px ${colors.legend}, 0 0 10px ${colors.gold}`,
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${badge.title}, ${levelText(badge)}${progress ? `, ${progress}` : ''}`}
        accessibilityHint="Ouvre le détail du badge"
        onPress={() => onOpen(badge)}
        {...press.handlers}
        style={{
          borderRadius: RADIUS,
          overflow: 'hidden',
          flex: 1,
          boxShadow: halo,
          ...(steel
            ? { borderWidth: legend ? 2.5 : 1.5, borderColor: legend ? colors.gold : steel.hi }
            : null),
        }}
        className={
          steel || mythic
            ? ''
            : unlocked
              ? 'border-2 border-highlight bg-surface'
              : `border border-dashed bg-surface ${isMythic(badge) ? 'border-mythic' : 'border-line'}`
        }
      >
        {steel ? (
          // The metal of the plate, lit from the top left like a medal.
          <Svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%">
            <Defs>
              <LinearGradient id={plate} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={steel.hi} />
                <Stop offset="0.6" stopColor={steel.base} />
                <Stop offset="1" stopColor={steel.lo} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${plate})`} />
          </Svg>
        ) : null}
        {mythic ? (
          <>
            <MythicPlate edge={3} radius={RADIUS} />
            <Shine color={colors['mythic-hi']} every={2000} />
          </>
        ) : null}
        {steel && rank >= 1 ? <Brushed color={steel.hi} /> : null}
        {steel && rank >= 4 ? <Facets color={steel.hi} /> : null}
        {steel && rank >= 2 ? (
          <Shine color={steel.hi} every={[0, 0, 5200, 4200, 3200, 2400][rank]} />
        ) : null}
        {steel && rank >= 3 ? (
          <Sparkles color={legend ? colors.gold : steel.hi} count={[0, 0, 0, 2, 4, 6][rank]} />
        ) : null}
        <View
          className={`flex-1 items-center gap-1.5 px-3 pb-3.5 pt-3 ${unlocked ? '' : 'opacity-60'}`}
        >
          <BadgeEmblem badge={badge} size={CREST} />
          {/* Always two lines' room, so a short title leaves the tile the same height. */}
          <Text
            numberOfLines={2}
            className={`h-10 text-center font-display-bold text-base uppercase leading-5 ${ink}`}
          >
            {badge.title}
          </Text>
          <View className="mt-auto w-full items-center">
            {mythic ? (
              <View className="items-center">
                <Text className="font-body-bold text-xs uppercase tracking-widest text-mythic-hi">
                  {TIER_LABELS.MYTHIC}
                </Text>
                {badge.share !== null ? (
                  <Text className="text-center font-body-semibold text-xs text-on-mythic">
                    {rarityShort(badge.share)}
                  </Text>
                ) : null}
              </View>
            ) : steel && badge.tier ? (
              <View className="items-center gap-1.5">
                <Text className="font-body-bold text-xs uppercase tracking-widest text-on-highlight">
                  {TIER_LABELS[badge.tier]}
                </Text>
                <Notches level={badge.level} levels={badge.levels} />
              </View>
            ) : unlocked ? (
              <Text className="font-body-bold text-xs uppercase tracking-widest text-brand">
                Débloqué
              </Text>
            ) : ratio !== null ? (
              <View className="w-full gap-1">
                <View className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
                  <View
                    className="h-full rounded-full bg-ink-muted"
                    style={{ width: `${ratio * 100}%` }}
                  />
                </View>
                <Text className="text-center font-body-semibold text-xs text-ink-muted">
                  {progress}
                </Text>
              </View>
            ) : (
              <Text className="font-body-semibold text-xs text-ink-muted">
                {badge.secret ? 'Secret' : 'À débloquer'}
              </Text>
            )}
          </View>
        </View>
        {unlocked ? null : (
          <View className="absolute left-2.5 top-2.5">
            <Lock size={14} color={colors['ink-muted']} strokeWidth={2.4} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * A tile still loading (#56): the shape of a badge, softly pulsing, while the next rows of the
 * grid arrive. Still with reduced motion, or with `pulse` off (the page arriving: nothing to
 * animate then but the page itself).
 */
export function BadgeTileSkeleton({ pulse = true }: { pulse?: boolean }) {
  const reduced = useReducedMotion();
  const still = reduced || !pulse;
  const [glow] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    if (still) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 550, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(glow, { toValue: 0.5, duration: 550, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, glow]);
  // Styled inline: className is not applied to Animated views.
  return (
    <Animated.View style={{ height: TILE_HEIGHT, opacity: still ? 0.75 : glow }}>
      <View
        accessible={false}
        style={{ borderRadius: RADIUS }}
        className="flex-1 items-center gap-3 border border-line bg-surface px-4 pt-5"
      >
        <View className="h-16 w-14 rounded-2xl bg-raised" />
        <View className="h-3 w-3/4 rounded-full bg-raised" />
        <View className="h-3 w-1/2 rounded-full bg-raised" />
      </View>
    </Animated.View>
  );
}

/** One notch per level under a metal badge, as many filled as levels reached. */
export function Notches({ level, levels }: { level: number; levels: number }) {
  return (
    <View className="flex-row gap-1">
      {Array.from({ length: levels }, (_, index) => (
        <View
          key={index}
          className={`h-1.5 w-3.5 rounded-full ${
            index < level ? 'bg-on-highlight' : 'border border-on-highlight/40'
          }`}
        />
      ))}
    </View>
  );
}
