import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';

import { agree, agreeAll, type Sex } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import type { TeammateStatus } from '../model/rateMatch';

export type ProgressPlayer = {
  id: string;
  name: string;
  photoUri: string | null;
  /** #183: "Notée", "Passée" for a woman. */
  sex?: Sex;
};

/**
 * The teammates to rate, as the squad screen of a sports game (#128, #153): one tile each, the
 * current one raised and framed in yellow with a spring, the rated ones ticked, the skipped
 * ones faded, and each status written under the name ("Noté", "À noter", "Passé"). Tapping a
 * tile goes to that teammate, to change a rating or come back to a skipped one. The opponents
 * follow the teammates, after a divider, under their own title on the same line, "Facultatif"
 * until rated (US-22). Scrolls sideways
 * when the squad is large.
 */
export function ProgressAvatars({
  players,
  statuses,
  current,
  onSelect,
  action,
  opponentFrom = players.length,
}: {
  players: readonly ProgressPlayer[];
  statuses: readonly TeammateStatus[];
  current: number;
  onSelect: (index: number) => void;
  /** A button on the right of the tiles, like "Valider toutes mes notes" (#45). */
  action?: ReactNode;
  /** Index of the first opponent in `players`; the teammates come before it (US-22). */
  opponentFrom?: number;
}) {
  // The count is about the teammates: rating opponents is optional.
  const rated = statuses.slice(0, opponentFrom).filter((status) => status === 'rated').length;
  // #183: "Tes coéquipières · 4/4 notées" when every teammate is a woman.
  const teammateSexes = players.slice(0, opponentFrom).map((player) => player.sex);
  const tile = (player: ProgressPlayer, index: number) => (
    <PlayerTile
      key={player.id}
      player={player}
      status={statuses[index] ?? 'todo'}
      active={index === current}
      onPress={() => onSelect(index)}
    />
  );
  const opponents = players.slice(opponentFrom);
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-3">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-shrink">
        {/* Each group has its title above its tiles, so both titles sit on the same line. */}
        <View className="flex-row gap-3 px-1 pb-2">
          <SquadGroup
            title={agreeAll(teammateSexes, 'Tes coéquipiers', 'Tes coéquipières')}
            detail={`${rated}/${opponentFrom} ${agreeAll(teammateSexes, 'notés', 'notées')}`}
            strongDetail
          >
            {players.slice(0, opponentFrom).map((player, index) => tile(player, index))}
          </SquadGroup>
          {opponents.length > 0 ? (
            <>
              <View className="w-px self-stretch bg-line" />
              <SquadGroup title="Adversaires" detail="facultatif">
                {opponents.map((player, index) => tile(player, opponentFrom + index))}
              </SquadGroup>
            </>
          ) : null}
        </View>
      </ScrollView>
      {action}
    </View>
  );
}

/**
 * One group of tiles under its title (US-22): the teammates with how many are rated, the
 * opponents with a reminder that rating them is a choice.
 */
function SquadGroup({
  title,
  detail,
  strongDetail = false,
  children,
}: {
  title: string;
  detail: string;
  strongDetail?: boolean;
  children: ReactNode;
}) {
  return (
    <View className="gap-1">
      <View className="flex-row items-baseline gap-2">
        <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
          {title}
        </Text>
        <Text
          className={
            strongDetail
              ? 'font-display-bold text-sm uppercase text-ink'
              : 'font-body text-xs text-ink-muted'
          }
        >
          {detail}
        </Text>
      </View>
      {/* Room above the tiles for the current one, raised. */}
      <View className="flex-row gap-2 pt-2">{children}</View>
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

  // #183: the status agrees with the player ("Notée", "Passée").
  const words = {
    rated: agree(player.sex, 'Noté', 'Notée'),
    skipped: agree(player.sex, 'Passé', 'Passée'),
    todo: 'À noter',
    optional: 'Facultatif',
  };
  const state = words[status].toLowerCase();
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
              : status === 'skipped' || status === 'optional'
                ? 'text-ink-muted'
                : 'text-brand'
          }`}
        >
          {words[status]}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
