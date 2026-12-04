import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { HandleLookup } from '@/features/player';
import { useTheme } from '@/shared/theme';
import { Button, PickList, TextField } from '@/shared/ui';

import { useFriends, type Friend } from '../api/useFriends';
import { pickableFriends } from '../model/friends';
import { PersonRow } from './PersonRow';

/**
 * Pick a friend to invite into a team or a match (#86); the ones already in or invited are left
 * out. With `onHandle`, another player is reached too, but only by their full handle (US-60).
 * Without friends, a way to the friends screen. The friends wait behind a button that counts the
 * ones left to invite (#227); open, a field filters them and the list scrolls.
 */
export function FriendPicker({
  excluded,
  onPick,
  busy = false,
  action = 'Inviter',
  onHandle,
}: {
  excluded: ReadonlySet<string>;
  onPick: (friend: Friend) => void;
  busy?: boolean;
  /** The button's label. */
  action?: string;
  /** Invites a player who is not a friend by their full handle; resolves once done. */
  onHandle?: (handle: string) => Promise<void>;
}) {
  const { colors } = useTheme();
  const friends = useFriends();
  const [query, setQuery] = useState('');
  const all = friends.data?.friends ?? [];
  const offered = pickableFriends(all, query, excluded);
  const left = pickableFriends(all, '', excluded).length;

  if (friends.isPending) {
    return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes amis" />;
  }
  const byHandle = onHandle ? (
    <HandleLookup
      label={all.length === 0 ? 'Son identifiant complet' : 'Ou par son identifiant complet'}
    >
      {(player, clear) =>
        player.id && excluded.has(player.id) ? (
          <Text className="font-body text-sm text-ink-muted">
            {player.displayName} est déjà là, ou déjà invité.
          </Text>
        ) : (
          <PersonRow
            name={player.displayName ?? ''}
            detail={player.handle ? `@${player.handle}` : null}
            photoUrl={player.photoUrl}
          >
            <Button
              label={action}
              size="sm"
              disabled={busy}
              onPress={async () => {
                await onHandle(player.handle ?? '');
                clear();
              }}
            />
          </PersonRow>
        )
      }
    </HandleLookup>
  ) : null;

  if (all.length === 0) {
    return (
      <View className="gap-2">
        <Text className="font-body text-sm text-ink-muted">
          {onHandle
            ? 'Tu n’as pas encore d’amis : invite un joueur avec son identifiant complet.'
            : 'Tu ne peux inviter que tes amis, et tu n’en as pas encore.'}
        </Text>
        <View className="self-start">
          <Button
            label="Ajouter des amis"
            variant="secondary"
            size="sm"
            // Social on its "Amis" side, with a way back to where the friends were missing.
            onPress={() => router.push({ pathname: '/social', params: { tab: 'amis', back: '1' } })}
          />
        </View>
        {byHandle}
      </View>
    );
  }

  return (
    <View className="gap-2">
      {left === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Tous tes amis sont déjà là ou invités.
        </Text>
      ) : (
        <PickList
          label="Choisir parmi mes amis"
          count={left}
          header={
            <TextField
              label="Chercher parmi tes amis"
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
          }
        >
          {offered.length === 0 ? (
            <Text className="font-body text-sm text-ink-muted">Aucun ami trouvé.</Text>
          ) : (
            offered.map((friend) => (
              <PersonRow
                key={friend.playerId}
                name={friend.displayName ?? ''}
                detail={friend.handle ? `@${friend.handle}` : null}
                photoUrl={friend.photoUrl}
              >
                <Button label={action} size="sm" onPress={() => onPick(friend)} disabled={busy} />
              </PersonRow>
            ))
          )}
        </PickList>
      )}
      {byHandle}
    </View>
  );
}
