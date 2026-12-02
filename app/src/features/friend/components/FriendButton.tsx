import { useState } from 'react';
import { Text, View } from 'react-native';

import { agree, type Sex } from '@/shared/grammar';
import { Button, Notice } from '@/shared/ui';

import { useAddFriend, useFriends, useRemoveFriend } from '../api/useFriends';
import { friendStatusOf } from '../model/friends';

/**
 * Where the logged-in player stands with someone, on their profile (US-60, US-61): ask them,
 * accept their request, or see that they are friends or asked already.
 */
export function FriendButton({ playerId, sex }: { playerId: string; sex?: Sex }) {
  const friends = useFriends();
  const add = useAddFriend();
  const remove = useRemoveFriend();
  const [error, setError] = useState<string | null>(null);
  if (friends.isPending) return null;
  const status = friendStatusOf(friends.data, playerId);

  return (
    <View className="gap-2">
      {status === 'FRIEND' ? (
        <Text className="font-body-semibold text-sm text-success">
          {agree(sex, 'Ton ami', 'Ton amie')}
        </Text>
      ) : status === 'REQUESTED' ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="font-body-semibold text-sm text-ink-muted">Demande envoyée</Text>
          <Button
            label="Annuler"
            variant="secondary"
            size="sm"
            disabled={remove.isPending}
            onPress={async () => setError(await remove.mutateAsync(playerId))}
          />
        </View>
      ) : (
        <View className="self-start">
          <Button
            label={status === 'INCOMING' ? 'Accepter sa demande' : 'Demander en ami'}
            icon="user-plus"
            size="sm"
            loading={add.isPending}
            onPress={async () => setError(await add.mutateAsync(playerId))}
          />
        </View>
      )}
      {error ? <Notice tone="error" message={error} /> : null}
    </View>
  );
}
