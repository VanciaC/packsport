import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { pickableFriends, useFriends } from '@/features/friend';
import { apiUrl } from '@/shared/config';
import { agreeAll } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Avatar, Button, Icon, Panel, TextField } from '@/shared/ui';

import {
  sideSize,
  withGuest,
  withPlayer,
  type PickedPlayer,
  type SideDraft,
} from '../model/newMatch';

/**
 * One side of "Nouveau match" (US-14, #33): who played on it. Players with the app are picked
 * among the player's friends (#86), filtered by a part of the name or the handle; players
 * without it are added as guests by name (US-12). The count shows against the format, so the captain sees when the side is complete.
 */
/** Friends offered at once; typing narrows them down. */
const SHOWN = 6;

export function SidePicker({
  title,
  side,
  onChange,
  taken,
  playersPerSide,
  maxPlayers,
}: {
  title: string;
  side: SideDraft;
  onChange: (side: SideDraft) => void;
  /** Players already in the other side: not offered here. */
  taken: ReadonlySet<string>;
  playersPerSide: number;
  maxPlayers: number;
}) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [guest, setGuest] = useState('');
  const friends = useFriends();
  const size = sideSize(side);
  const full = size >= maxPlayers;
  const picked = new Set(side.players.map((player) => player.id));
  // #86: only friends are picked; the ones already on either side are left out.
  const results = pickableFriends(
    friends.data?.friends ?? [],
    query,
    new Set([...picked, ...taken]),
  ).slice(0, SHOWN);

  // #183: "joueuses" when every one on the side is a woman; a guest has no sex, so masculine.
  const sexes = [...side.players.map((player) => player.sex), ...side.guests.map(() => null)];

  const add = (player: PickedPlayer) => {
    onChange(withPlayer(side, player));
    setQuery('');
  };

  return (
    <Panel
      title={title}
      hint={`${size} / ${playersPerSide} ${agreeAll(sexes, 'joueurs', 'joueuses')}${size > playersPerSide ? ` (dont ${size - playersPerSide} remplaçant${size - playersPerSide > 1 ? 's' : ''})` : ''}`}
    >
      {/* Who is on the side: tap the cross to take a player out. */}
      {size > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {side.players.map((player) => (
            <Chip
              key={player.id}
              name={player.displayName}
              photoUrl={player.photoUrl}
              onRemove={() =>
                onChange({ ...side, players: side.players.filter((p) => p.id !== player.id) })
              }
            />
          ))}
          {side.guests.map((name, index) => (
            <Chip
              key={`guest-${index}`}
              name={name}
              guest
              onRemove={() =>
                onChange({ ...side, guests: side.guests.filter((_, i) => i !== index) })
              }
            />
          ))}
        </View>
      ) : null}

      {full ? (
        <Text className="font-body-semibold text-sm text-ink-muted">
          Équipe complète, remplaçants compris.
        </Text>
      ) : (
        <>
          <TextField
            label="Ajouter un ami"
            hint="Seuls tes amis de l’app peuvent être ajoutés. Son pseudo, son nom ou son identifiant."
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View className="gap-1.5">
            {friends.isPending ? (
              <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes amis" />
            ) : null}
            {!friends.isPending && (friends.data?.friends?.length ?? 0) === 0 ? (
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="min-w-[200px] flex-1 font-body text-sm text-ink-muted">
                  Pas encore d’amis sur l’app : ajoute-les d’abord, ou mets un invité.
                </Text>
                <Button
                  label="Mes amis"
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push('/friends')}
                />
              </View>
            ) : null}
            {!friends.isPending &&
            (friends.data?.friends?.length ?? 0) > 0 &&
            results.length === 0 ? (
              <Text className="font-body text-sm text-ink-muted">
                {query.trim()
                  ? 'Aucun ami trouvé. Pas sur l’app ? Ajoute-le comme invité.'
                  : 'Tous tes amis sont déjà dans le match.'}
              </Text>
            ) : null}
            {results.map((player) => (
              <Pressable
                key={player.playerId}
                accessibilityRole="button"
                accessibilityLabel={`Ajouter ${player.handle ?? player.displayName}`}
                onPress={() =>
                  add({
                    id: player.playerId!,
                    displayName: player.displayName ?? '',
                    photoUrl: player.photoUrl,
                    sex: player.sex,
                  })
                }
                className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2 active:border-brand active:bg-raised"
              >
                <Avatar
                  name={player.displayName ?? '?'}
                  photoUri={apiUrl(player.photoUrl)}
                  size={34}
                />
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                    {player.displayName}
                  </Text>
                  <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                    @{player.handle}
                  </Text>
                </View>
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-brand">
                  <Text className="font-display-bold text-xl leading-6 text-on-brand">+</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <View className="flex-row items-end gap-2">
            <View className="flex-1">
              <TextField
                label="Ou un invité, sans l’app"
                value={guest}
                onChangeText={setGuest}
                onSubmitEditing={() => {
                  onChange(withGuest(side, guest));
                  setGuest('');
                }}
              />
            </View>
            <Button
              label="Ajouter"
              variant="secondary"
              size="sm"
              disabled={!guest.trim()}
              onPress={() => {
                onChange(withGuest(side, guest));
                setGuest('');
              }}
            />
          </View>
        </>
      )}
      {/* The icon is here so the check mark of a complete side reads at a glance. */}
      {size >= playersPerSide ? (
        <View className="flex-row items-center gap-1.5">
          <Icon name="check" color={colors['fair-play']} size={16} strokeWidth={3} />
          <Text className="font-body-semibold text-sm text-fair-play">
            {agreeAll(sexes, 'Assez de joueurs', 'Assez de joueuses')}
          </Text>
        </View>
      ) : null}
    </Panel>
  );
}

function Chip({
  name,
  photoUrl,
  guest = false,
  onRemove,
}: {
  name: string;
  photoUrl?: string | null;
  guest?: boolean;
  onRemove: () => void;
}) {
  return (
    <View className="flex-row items-center gap-2 rounded-full border border-line bg-raised py-1 pl-1 pr-2">
      <Avatar name={name} photoUri={apiUrl(photoUrl)} size={26} />
      <Text className="font-body-semibold text-sm text-ink">{name}</Text>
      {guest ? (
        <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
          Invité
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Retirer ${name}`}
        onPress={onRemove}
        hitSlop={8}
        className="h-6 w-6 items-center justify-center rounded-full active:bg-danger-soft"
      >
        <Text className="font-body-bold text-base leading-5 text-ink-muted">×</Text>
      </Pressable>
    </View>
  );
}
