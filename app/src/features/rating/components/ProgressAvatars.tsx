import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Avatar, Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import type { TeammateStatus } from '../model/rateMatch';

export type ProgressPlayer = { id: string; name: string; photoUri: string | null };

/**
 * The teammates to rate, as the squad screen of a sports game (#128, #153): one tile each, the
 * current one raised and framed in yellow with a spring, the rated ones ticked, the skipped
 * ones faded, and each status written under the name ("Noté", "À noter", "Passé"). Tapping a
 * tile goes to that teammate, to change a rating or come back to a skipped one. Scrolls sideways
 * when the squad is large.
 */
export function ProgressAvatars({
  players,
  statuses,
  current,
  onSelect,
  action,
}: {
  players: readonly ProgressPlayer[];
  statuses: readonly TeammateStatus[];
  current: number;
  onSelect: (index: number) => void;
  /** A button on the right of the tiles, like "Valider toutes mes notes" (#45). */
  action?: ReactNode;
}) {
  const rated = statuses.filter((status) => status === 'rated').length;
  return (
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
          Tes coéquipiers
        </Text>
        <Text className="font-display-bold text-base uppercase text-ink">
          {rated}/{players.length} notés
        </Text>
      </View>
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-shrink">
          <View className="flex-row gap-2 px-1 pb-2 pt-3">
            {players.map((player, index) => (
              <PlayerTile
                key={player.id}
                player={player}
                status={statuses[index] ?? 'todo'}
                active={index === current}
                onPress={() => onSelect(index)}
              />
            ))}
          </View>
        </ScrollView>
        {action}
      </View>
    </View>
  );
}

function PlayerTile({
  player,
  status,
  active,
  onPress,
}: {
  player: ProgressPlayer;
  status: TeammateStatus;
  active: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [lift] = useState(() => new Animated.Value(active ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      lift.setValue(active ? 1 : 0);
      return;
    }
    Animated.spring(lift, {
      toValue: active ? 1 : 0,
      speed: 16,
      bounciness: 10,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [active, reduced, lift]);

  const state = { rated: 'noté', skipped: 'passé', todo: 'à noter' }[status];
  return (
    <Animated.View
      style={{
        transform: [
          { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
          { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) },
        ],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${player.name}, ${state}`}
        accessibilityState={{ selected: active }}
        onPress={onPress}
        className={`w-[72px] items-center gap-0.5 rounded-xl border-2 px-1 py-1.5 ${
          active ? 'border-brand bg-raised' : 'border-line bg-surface'
        } ${status === 'skipped' && !active ? 'opacity-40' : ''}`}
      >
        <View>
          <Avatar name={player.name} photoUri={player.photoUri} size={36} />
          {status === 'rated' ? (
            <View className="absolute -bottom-0.5 -right-0.5 h-5 w-5 items-center justify-center rounded-full border-2 border-surface bg-highlight">
              <Icon name="check" size={11} strokeWidth={3} color={colors['on-highlight']} />
            </View>
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          className={`max-w-full text-xs ${active ? 'font-body-bold text-brand' : 'font-body text-ink-muted'}`}
        >
          {player.name}
        </Text>
        {/* Said in words, so nobody has to guess what a colour means (#45). */}
        <Text
          className={`font-body-bold text-[10px] uppercase tracking-widest ${
            status === 'rated'
              ? 'text-fair-play'
              : status === 'skipped'
                ? 'text-ink-muted'
                : 'text-brand'
          }`}
        >
          {{ rated: 'Noté', skipped: 'Passé', todo: 'À noter' }[status]}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
