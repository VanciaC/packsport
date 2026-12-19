import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { HandleLookup } from '@/features/player';
import { apiUrl } from '@/shared/config';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  Button,
  ConfirmButton,
  DeclineButton,
  NewsPanel,
  PageHeader,
  Panel,
  PeopleScroll,
  PlayerLink,
  RequestCard,
  RequestSubject,
  Screen,
  ScrollAnchor,
  TextField,
  Title,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';
import { anchors } from '@/shared/links';

import {
  useAddFriend,
  useFriends,
  useMarkAcceptancesSeen,
  useRemoveFriend,
  type Friend,
} from '../api/useFriends';
import { FriendActions, removalMessage } from '../components/FriendActions';
import { FriendSuggestions } from '../components/FriendSuggestions';
import { PersonRow } from '../components/PersonRow';
import { useNowFriends } from '../components/useNowFriends';
import { friendStatusOf, pickableFriends } from '../model/friends';

/** Past this many friends, a field searches among them; the list scrolls from the same point. */
const SEARCH_FROM = 5;

/**
 * "Mes amis" (US-60): ask a player of the app by their full handle, answer the requests
 * received, see one's friends. A new player is found by their full handle only: "Hugo" alone
 * finds nobody. Among one's own friends, a name is enough, and the list scrolls inside its panel
 * past five (#226).
 */
export function FriendsScreen({
  friendAction,
  ringOf,
}: {
  /** A button on each friend's row: inviting them into a team, given by the route. */
  friendAction?: (friend: Friend, done?: () => void) => ReactNode;
  /** The colour of a player's frame, to ring their photo (#331), given by the route. */
  ringOf?: (playerId: string | undefined) => string | undefined;
} = {}) {
  return (
    <Screen insideTabs>
      <PageHeader action={<MyAvatarLink />}>
        <Title subtitle="Tu peux inviter tes amis dans tes équipes et tes matchs">Mes amis</Title>
      </PageHeader>
      {/* #392: friend requests, and who accepted mine. */}
      <NewsPanel pages={['friends']} />
      <FriendsContent friendAction={friendAction} ringOf={ringOf} />
    </Screen>
  );
}

/**
 * The page without its frame and title: the "Amis" side of "Social" (#233). `requests: false`
 * when the page shows the requests received elsewhere ("À traiter"); `friendAction` adds a
 * button on each friend's row (inviting them into a team, from the team feature).
 */
export function FriendsContent({
  requests = true,
  friendAction,
  ringOf,
}: {
  requests?: boolean;
  friendAction?: (friend: Friend, done?: () => void) => ReactNode;
  /** The colour of a player's frame, to ring their photo (#331), given by the route. */
  ringOf?: (playerId: string | undefined) => string | undefined;
} = {}) {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const friends = useFriends();
  const nowFriends = useNowFriends();
  const add = useAddFriend(nowFriends);
  const remove = useRemoveFriend();
  const setError = useErrorToast();
  const lists = friends.data;
  const busy = add.isPending || remove.isPending;
  // #357: the friends page shows who accepted: "Du nouveau !" no longer needs to.
  const accepted = lists?.newlyAccepted?.length ?? 0;
  const { mutate: markSeen } = useMarkAcceptancesSeen();
  useEffect(() => {
    if (accepted > 0) markSeen();
  }, [accepted, markSeen]);
  const [query, setQuery] = useState('');
  const all = lists?.friends ?? [];
  // By name or nickname, accents aside: the "#" tag is not needed among friends.
  const shown = pickableFriends(all, query);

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
      {friends.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes amis" />
      ) : (
        <>
          {/* What waits for an answer first, received then sent; then adding a friend; then the friends. */}
          {requests ? <FriendRequests /> : null}

          {(lists?.outgoing?.length ?? 0) > 0 ? (
            <Panel
              title="Demandes envoyées"
              hint="En attente de leur réponse : tu peux les annuler"
            >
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
                      <Text className="font-body-semibold text-xs text-ink-muted">
                        Demande envoyée
                      </Text>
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

          {/* #358: the players met in matches, to add or look up. */}
          <FriendSuggestions />

          <Panel
            title={`Mes amis (${all.length})`}
            // #269: being friends lets the other put you in a match; you can always leave it.
            hint="Tes amis peuvent t’inscrire à leurs matchs ; tu peux toujours te retirer."
          >
            {all.length === 0 ? (
              <Text className="font-body text-sm text-ink-muted">
                Pas encore d’amis. Ajoute tes coéquipiers ci-dessus avec leur identifiant complet.
              </Text>
            ) : (
              <>
                {all.length > SEARCH_FROM ? (
                  <TextField
                    label="Chercher parmi mes amis"
                    hint="Par son nom ou son pseudo."
                    value={query}
                    onChangeText={setQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                ) : null}
                <PeopleScroll>
                  {shown.length === 0 ? (
                    <Text className="font-body text-sm text-ink-muted">Aucun ami de ce nom.</Text>
                  ) : (
                    shown.map((friend) => (
                      // #289: on a phone, one "…" beside the name keeps the row one line
                      // high; it opens a window naming the actions.
                      <FriendRow
                        key={friend.playerId}
                        friend={friend}
                        ringColor={ringOf?.(friend.playerId)}
                      >
                        {wide ? (
                          <>
                            {friendAction?.(friend)}
                            <ConfirmButton
                              label="Retirer"
                              variant="danger"
                              size="xs"
                              title={`Retirer ${friend.displayName ?? ''} ?`}
                              message={removalMessage(friend)}
                              confirmLabel="Retirer"
                              onConfirm={() => drop(friend.playerId)}
                              disabled={busy}
                            />
                          </>
                        ) : (
                          <FriendActions
                            friend={friend}
                            action={friendAction ? (done) => friendAction(friend, done) : undefined}
                            onRemove={() => drop(friend.playerId)}
                            disabled={busy}
                          />
                        )}
                      </FriendRow>
                    ))
                  )}
                </PeopleScroll>
              </>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

/** The friend requests received (#86), to accept or decline; nothing when there are none. */
export function FriendRequests() {
  const friends = useFriends();
  const nowFriends = useNowFriends();
  const add = useAddFriend(nowFriends);
  const remove = useRemoveFriend();
  const setError = useErrorToast();
  const busy = add.isPending || remove.isPending;
  const incoming = friends.data?.incoming ?? [];
  if (incoming.length === 0) return null;

  return (
    <ScrollAnchor id={anchors.friendRequests}>
      <Panel title="Demandes d’amis" hint="Ces joueurs veulent être tes amis">
        {incoming.map((friend) => (
          // #393: a push about this request opens the page at it.
          <ScrollAnchor key={friend.playerId} id={anchors.friendRequest(friend.playerId ?? '')}>
            <RequestCard
              decline={
                <DeclineButton
                  label="Refuser"
                  accessibilityLabel={`Refuser la demande de ${friend.displayName ?? ''}`}
                  disabled={busy}
                  onPress={async () => setError(await remove.mutateAsync(friend.playerId!))}
                />
              }
              action={
                <Button
                  label="Accepter"
                  size="sm"
                  disabled={busy}
                  onPress={async () => setError(await add.mutateAsync(friend.playerId!))}
                />
              }
            >
              {/* The photo and the name open the player's profile (US-61). */}
              <PlayerLink playerId={friend.playerId} name={friend.displayName ?? ''}>
                <RequestSubject
                  picture={
                    <Avatar
                      name={friend.displayName || '?'}
                      photoUri={apiUrl(friend.photoUrl)}
                      size={44}
                    />
                  }
                  title={friend.displayName ?? ''}
                  detail={friend.handle ? `@${friend.handle}` : null}
                />
              </PlayerLink>
            </RequestCard>
          </ScrollAnchor>
        ))}
      </Panel>
    </ScrollAnchor>
  );
}

function FriendRow({
  friend,
  ringColor,
  children,
}: {
  friend: Friend;
  ringColor?: string;
  children: ReactNode;
}) {
  return (
    <PersonRow
      name={friend.displayName ?? ''}
      detail={friend.handle ? `@${friend.handle}` : null}
      photoUrl={friend.photoUrl}
      ringColor={ringColor}
      profileId={friend.playerId}
    >
      {children}
    </PersonRow>
  );
}
