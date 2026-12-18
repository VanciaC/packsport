import { Text, View } from 'react-native';

import { agree, type Sex } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Button, Icon, useErrorToast } from '@/shared/ui';

import { useAddFriend, useFriends, useRemoveFriend } from '../api/useFriends';
import { friendStatusOf } from '../model/friends';
import { useNowFriends } from './useNowFriends';

/**
 * Where the logged-in player stands with someone, on their profile (US-60, US-61): ask them,
 * accept their request, or see that they are friends or asked already.
 */
export function FriendButton({ playerId, sex }: { playerId: string; sex?: Sex }) {
  const friends = useFriends();
  const add = useAddFriend(useNowFriends());
  const remove = useRemoveFriend();
  const setError = useErrorToast();
  const { colors } = useTheme();
  if (friends.isPending) return null;
  const status = friendStatusOf(friends.data, playerId);

  return (
    // #289: a status reads as a pill under the name, like a badge; an action as a button.
    <View className="flex-row flex-wrap items-center gap-2">
      {status === 'FRIEND' ? (
        <View className="flex-row items-center gap-1.5 rounded-full bg-success-soft px-3 py-1">
          <Icon name="check" color={colors.success} size={14} strokeWidth={3} />
          <Text className="font-body-bold text-xs uppercase tracking-wider text-success">
            {agree(sex, 'Ton ami', 'Ton amie')}
          </Text>
        </View>
      ) : status === 'REQUESTED' ? (
        <>
          <View className="flex-row items-center gap-1.5 rounded-full bg-raised px-3 py-1">
            <Icon name="clock" color={colors['ink-muted']} size={14} strokeWidth={2.5} />
            <Text className="font-body-bold text-xs uppercase tracking-wider text-ink-muted">
              Demande envoyée
            </Text>
          </View>
          <Button
            label="Annuler"
            variant="secondary"
            size="xs"
            disabled={remove.isPending}
            onPress={async () => setError(await remove.mutateAsync(playerId))}
          />
        </>
      ) : (
        <View>
          <Button
            label={status === 'INCOMING' ? 'Accepter sa demande' : 'Demander en ami'}
            icon="user-plus"
            size="sm"
            loading={add.isPending}
            onPress={async () => setError(await add.mutateAsync(playerId))}
          />
        </View>
      )}
    </View>
  );
}
