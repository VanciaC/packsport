import { type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { HandleLookup } from '@/features/player';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Button, Panel, Screen, Title, useErrorToast, ScrollAnchor } from '@/shared/ui';

import { useAddFriend, useFriends, useRemoveFriend, type Friend } from '../api/useFriends';
import { PersonRow } from '../components/PersonRow';
import { friendStatusOf } from '../model/friends';

/**
 * "Mes amis" (US-60): ask a player of the app by their full handle, answer the requests
 * received, see one's friends. There is no search by name: "Hugo" alone finds nobody.
 */
export function FriendsScreen() {
  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Title subtitle="Tu peux inviter tes amis dans tes équipes et tes matchs">Mes amis</Title>
        </View>
        <MyAvatarLink />
      </View>
      <FriendsContent />
    </Screen>
  );
}

/** The page without its frame and title: also the "Amis" side of "Social" on a phone (#233). */
export function FriendsContent() {
  const { colors } = useTheme();
  const friends = useFriends();
  const add = useAddFriend();
  const remove = useRemoveFriend();
  const setError = useErrorToast();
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

  return (
    <>
      <Panel
        title="Ajouter un ami"
        hint="Demande-lui son identifiant complet : il est sur son profil, sous son nom."
      >
        <HandleLookup label="Son identifiant complet">
          {(player, clear) => {
            const status = friendStatusOf(lists, player.id ?? '');
            return (
              <PersonRow
                name={player.displayName ?? ''}
                detail={player.handle ? `@${player.handle}` : null}
                photoUrl={player.photoUrl}
                profileId={player.id}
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
                    onPress={async () => {
                      await ask(player.id);
                      clear();
                    }}
                    disabled={busy}
                  />
                )}
              </PersonRow>
            );
          }}
        </HandleLookup>
      </Panel>

      {friends.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes amis" />
      ) : (
        <>
          {(lists?.incoming?.length ?? 0) > 0 ? (
            <ScrollAnchor id="friend-requests">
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
            </ScrollAnchor>
          ) : null}

          <Panel title={`Mes amis (${lists?.friends?.length ?? 0})`}>
            {(lists?.friends?.length ?? 0) === 0 ? (
              <Text className="font-body text-sm text-ink-muted">
                Pas encore d’amis. Ajoute tes coéquipiers ci-dessus avec leur identifiant complet.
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
    </>
  );
}

function FriendRow({ friend, children }: { friend: Friend; children: ReactNode }) {
  return (
    <PersonRow
      name={friend.displayName ?? ''}
      detail={friend.handle ? `@${friend.handle}` : null}
      photoUrl={friend.photoUrl}
      profileId={friend.playerId}
    >
      {children}
    </PersonRow>
  );
}
