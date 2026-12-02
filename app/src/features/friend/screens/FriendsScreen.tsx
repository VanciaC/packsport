import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { SEARCH_MIN, usePlayerSearch } from '@/features/player';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Button, Notice, Panel, Screen, TextField, Title, useDebouncedValue } from '@/shared/ui';

import { useAddFriend, useFriends, useRemoveFriend, type Friend } from '../api/useFriends';
import { PersonRow } from '../components/PersonRow';
import { friendStatusOf } from '../model/friends';

/**
 * "Mes amis" (#86): find a player of the app and ask them, answer the requests received, see
 * one's friends. Only friends can be invited to a team or a match.
 */
export function FriendsScreen() {
  const { colors } = useTheme();
  const friends = useFriends();
  const add = useAddFriend();
  const remove = useRemoveFriend();
  const [query, setQuery] = useState('');
  const search = usePlayerSearch(useDebouncedValue(query));
  const [error, setError] = useState<string | null>(null);
  const lists = friends.data;
  const busy = add.isPending || remove.isPending;

  const ask = async (playerId: string | undefined) => {
    if (!playerId) return;
    setError(await add.mutateAsync(playerId));
  };
  const drop = async (playerId: string | undefined) => {
    if (!playerId) return;
    setError(await remove.mutateAsync(playerId));
  };

  const found = query.trim().length >= SEARCH_MIN ? (search.data ?? []) : [];

  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Title subtitle="Tu peux inviter tes amis dans tes équipes et tes matchs">Mes amis</Title>
        </View>
        <MyAvatarLink />
      </View>

      {error ? <Notice tone="error" message={error} /> : null}

      <Panel title="Ajouter un ami">
        <TextField
          label="Chercher un joueur de l’app"
          hint={`Son pseudo, son nom ou son identifiant (Zizou#K7Q), ${SEARCH_MIN} lettres minimum.`}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {search.isFetching && found.length === 0 ? (
          <ActivityIndicator color={colors.brand} accessibilityLabel="Recherche" />
        ) : null}
        {query.trim().length >= SEARCH_MIN && !search.isFetching && found.length === 0 ? (
          <Text className="font-body text-sm text-ink-muted">Personne trouvé.</Text>
        ) : null}
        {found.map((player) => {
          const status = friendStatusOf(lists, player.id ?? '');
          return (
            <PersonRow
              key={player.id}
              name={player.displayName ?? ''}
              detail={player.handle ? `@${player.handle}` : null}
              photoUrl={player.photoUrl}
            >
              {status === 'FRIEND' ? (
                <Text className="font-body-semibold text-xs text-success">
                  {agree(player.sex, 'Ton ami', 'Ton amie')}
                </Text>
              ) : status === 'REQUESTED' ? (
                <Text className="font-body-semibold text-xs text-ink-muted">Demande envoyée</Text>
              ) : (
                <Button
                  label={status === 'INCOMING' ? 'Accepter' : 'Ajouter'}
                  size="sm"
                  onPress={() => ask(player.id)}
                  disabled={busy}
                />
              )}
            </PersonRow>
          );
        })}
      </Panel>

      {friends.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes amis" />
      ) : (
        <>
          {(lists?.incoming?.length ?? 0) > 0 ? (
            <Panel title="Demandes reçues" hint="Ces joueurs veulent être tes amis">
              {lists!.incoming!.map((friend) => (
                <FriendRow key={friend.playerId} friend={friend}>
                  <Button
                    label="Refuser"
                    variant="secondary"
                    size="sm"
                    onPress={() => drop(friend.playerId)}
                    disabled={busy}
                  />
                  <Button
                    label="Accepter"
                    size="sm"
                    onPress={() => ask(friend.playerId)}
                    disabled={busy}
                  />
                </FriendRow>
              ))}
            </Panel>
          ) : null}

          <Panel title={`Mes amis (${lists?.friends?.length ?? 0})`}>
            {(lists?.friends?.length ?? 0) === 0 ? (
              <Text className="font-body text-sm text-ink-muted">
                Pas encore d’amis. Cherche tes coéquipiers ci-dessus et envoie-leur une demande.
              </Text>
            ) : (
              lists!.friends!.map((friend) => (
                <FriendRow key={friend.playerId} friend={friend}>
                  <Button
                    label="Retirer"
                    variant="secondary"
                    size="sm"
                    onPress={() => drop(friend.playerId)}
                    disabled={busy}
                  />
                </FriendRow>
              ))
            )}
          </Panel>

          {(lists?.outgoing?.length ?? 0) > 0 ? (
            <Panel title="Demandes envoyées" hint="En attente de leur réponse">
              {lists!.outgoing!.map((friend) => (
                <FriendRow key={friend.playerId} friend={friend}>
                  <Button
                    label="Annuler"
                    variant="secondary"
                    size="sm"
                    onPress={() => drop(friend.playerId)}
                    disabled={busy}
                  />
                </FriendRow>
              ))}
            </Panel>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function FriendRow({ friend, children }: { friend: Friend; children: ReactNode }) {
  return (
    <PersonRow
      name={friend.displayName ?? ''}
      detail={friend.handle ? `@${friend.handle}` : null}
      photoUrl={friend.photoUrl}
    >
      {children}
    </PersonRow>
  );
}
