import { type ReactNode, useEffect, useRef, useState } from 'react';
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
 * until rated (US-22). Scrolls sideways when the squad is large.
 *
 * A tile cuts a long name: hovering it, or holding it down on a phone, writes the full name in
 * place of its group's title. Not in a bubble, which the sideways scroll would cut off.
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
  // The tile hovered or held down, whose full name is shown.
  const [peek, setPeek] = useState<number | null>(null);
  const peekLine = (from: number, to: number) => {
    if (peek === null || peek < from || peek >= to) return undefined;
    const player = players[peek];
    return player
      ? { name: player.name, status: statuses[peek] ?? 'todo', sex: player.sex }
      : undefined;
  };
  // #183: "Tes coéquipières · 4/4 notées" when every teammate is a woman.
  const teammateSexes = players.slice(0, opponentFrom).map((player) => player.sex);
  const tile = (player: ProgressPlayer, index: number) => (
    <PlayerTile
      key={player.id}
      player={player}
      status={statuses[index] ?? 'todo'}
      active={index === current}
      onPress={() => onSelect(index)}
      onPeek={(on) => setPeek((shown) => (on ? index : shown === index ? null : shown))}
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
            peek={peekLine(0, opponentFrom)}
          >
            {players.slice(0, opponentFrom).map((player, index) => tile(player, index))}
          </SquadGroup>
          {opponents.length > 0 ? (
            <>
              <View className="w-px self-stretch bg-line" />
              <SquadGroup
                title="Adversaires"
                detail="facultatif"
                peek={peekLine(opponentFrom, players.length)}
              >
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
  peek,
  children,
}: {
  title: string;
  detail: string;
  strongDetail?: boolean;
  /** A tile hovered or held down: its full name replaces the title. */
  peek?: { name: string; status: TeammateStatus; sex?: Sex };
  children: ReactNode;
}) {
  return (
    <View className="gap-1">
      {/* The title line; a hovered or held tile’s full name covers it, on the page’s
          colour and as wide as the group, so a long name never pushes the tiles. */}
      <View className="h-5">
        <View className="h-5 flex-row items-baseline gap-2">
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
        {peek ? (
          <View className="absolute inset-x-0 top-0 z-10 h-5 flex-row items-baseline gap-2 bg-canvas">
            <Text numberOfLines={1} className="font-display-bold text-sm uppercase text-brand">
              {peek.name}
            </Text>
            <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
              {statusWord(peek.status, peek.sex).toLowerCase()}
            </Text>
          </View>
        ) : null}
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
  onPeek,
}: {
  player: ProgressPlayer;
  status: TeammateStatus;
  active: boolean;
  onPress: () => void;
  /** Shows (true) or hides the full name, on hover or a long press. */
  onPeek: (on: boolean) => void;
}) {
  // A long press shows the name, kept a moment after the finger lifts so it can be read; a plain
  // tap does not touch it. The tile's texts cannot be selected: on a phone, holding a finger on
  // a text selects it, which the web counts as the end of the press and would hide the name.
  const held = useRef(false);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (hide.current) clearTimeout(hide.current);
    },
    [],
  );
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

  const word = statusWord(status, player.sex);
  const state = word.toLowerCase();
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
        onHoverIn={() => onPeek(true)}
        onHoverOut={() => onPeek(false)}
        onLongPress={() => {
          if (hide.current) clearTimeout(hide.current);
          held.current = true;
          onPeek(true);
        }}
        onPressOut={() => {
          if (!held.current) return;
          held.current = false;
          hide.current = setTimeout(() => onPeek(false), PEEK_AFTER_RELEASE_MS);
        }}
        delayLongPress={350}
        className={`w-[72px] select-none items-center gap-0.5 rounded-xl border-2 px-1 py-1.5 ${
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
          selectable={false}
          numberOfLines={1}
          className={`max-w-full text-xs ${active ? 'font-body-bold text-brand' : 'font-body text-ink-muted'}`}
        >
          {player.name}
        </Text>
        {/* Said in words, so nobody has to guess what a colour means (#45). */}
        <Text
          selectable={false}
          className={`font-body-bold text-[10px] uppercase tracking-widest ${
            status === 'rated'
              ? 'text-fair-play'
              : status === 'skipped' || status === 'optional'
                ? 'text-ink-muted'
                : 'text-brand'
          }`}
        >
          {word}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** How long a name shown by a long press stays after the finger lifts. */
const PEEK_AFTER_RELEASE_MS = 1500;

/** #183: the status agrees with the player ("Notée", "Passée"). */
function statusWord(status: TeammateStatus, sex: Sex | undefined): string {
  switch (status) {
    case 'rated':
      return agree(sex, 'Noté', 'Notée');
    case 'skipped':
      return agree(sex, 'Passé', 'Passée');
    case 'todo':
      return 'À noter';
    case 'optional':
      return 'Facultatif';
  }
}
