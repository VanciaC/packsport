import { Lock } from 'lucide-react-native';
import { useId } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { usePressScale } from '@/shared/ui';

import { levelText, progressRatio, progressText, TIER_LABELS, type Badge } from '../model/badges';
import { BadgeEmblem } from './BadgeEmblem';
import { metal, svgId } from './tierColors';

const RADIUS = 18;

/**
 * One badge of the showcase (#56), a tile of the grid that opens its details.
 * - A badge with levels, once unlocked, is a plate in its metal from edge to edge, its crest on
 *   it, the level's name and six notches, as many filled as levels reached.
 * - A badge with one level, once unlocked, stays night blue with a yellow edge and its round
 *   medal: told apart from the metals at a glance.
 * - Locked, it is dimmed with a padlock, and says how far along I am.
 */
export function BadgeTile({ badge, onOpen }: { badge: Badge; onOpen: (badge: Badge) => void }) {
  const { colors } = useTheme();
  const id = useId();
  const press = usePressScale(0.96);
  const unlocked = badge.level > 0;
  const steel = unlocked && badge.tier ? metal(colors, badge.tier) : null;
  const ratio = progressRatio(badge);
  const progress = progressText(badge);
  const plate = svgId(id, 'plate');
  const ink = steel ? 'text-on-highlight' : unlocked ? 'text-ink' : 'text-ink-muted';

  return (
    <Animated.View style={[press.style, { flex: 1 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${badge.title}, ${levelText(badge)}${progress ? `, ${progress}` : ''}${
          badge.isNew ? ', nouveau' : ''
        }`}
        accessibilityHint="Ouvre le détail du badge"
        onPress={() => onOpen(badge)}
        {...press.handlers}
        style={{ borderRadius: RADIUS, overflow: 'hidden', flex: 1 }}
        className={
          steel
            ? ''
            : unlocked
              ? 'border-2 border-highlight bg-surface'
              : 'border border-dashed border-line bg-surface'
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
        <View
          className={`flex-1 items-center gap-2 px-3 pb-3.5 pt-4 ${unlocked ? '' : 'opacity-60'}`}
        >
          <BadgeEmblem badge={badge} size={60} />
          <Text
            numberOfLines={2}
            className={`text-center font-display-bold text-base uppercase leading-5 ${ink}`}
          >
            {badge.title}
          </Text>
          <View className="mt-auto w-full items-center">
            {steel && badge.tier ? (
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
        {badge.isNew ? (
          <Text className="absolute right-2 top-2 rounded-full bg-danger px-2 font-body-bold text-[10px] uppercase leading-5 tracking-wider text-canvas">
            Nouveau
          </Text>
        ) : null}
      </Pressable>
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
