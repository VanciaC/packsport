import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Avatar, Icon } from '@/shared/ui';

import type { TeammateStatus } from '../model/rateMatch';

export type ProgressPlayer = { id: string; name: string; photoUri: string | null };

/**
 * The teammates of the rating flow in a row (#128, mock-up): the current one larger and ringed,
 * the rated ones with a yellow check, the skipped ones faded. Tapping one goes to them, to
 * change a rating or come back to a skipped player.
 */
export function ProgressAvatars({
  players,
  statuses,
  current,
  onSelect,
}: {
  players: readonly ProgressPlayer[];
  statuses: readonly TeammateStatus[];
  current: number;
  onSelect: (index: number) => void;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-3">
      {players.map((player, index) => {
        const status = statuses[index];
        const active = index === current;
        const state = { rated: 'noté', skipped: 'passé', todo: 'à noter' }[status ?? 'todo'];
        return (
          <Pressable
            key={player.id}
            accessibilityRole="button"
            accessibilityLabel={`${player.name}, ${state}`}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(index)}
            className={`items-center gap-1 ${status === 'skipped' && !active ? 'opacity-40' : ''}`}
          >
            <View className={`rounded-full ${active ? 'border-2 border-ink p-0.5' : ''}`}>
              <Avatar name={player.name} photoUri={player.photoUri} size={active ? 52 : 40} />
              {status === 'rated' ? (
                <View className="absolute -bottom-0.5 -right-0.5 h-5 w-5 items-center justify-center rounded-full border-2 border-canvas bg-highlight">
                  <Icon name="check" size={11} strokeWidth={3} color={colors['on-highlight']} />
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              className={`max-w-16 text-[11px] ${active ? 'font-body-bold text-ink' : 'font-body text-ink-muted'}`}
            >
              {player.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
