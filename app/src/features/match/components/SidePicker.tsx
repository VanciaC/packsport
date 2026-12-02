import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { SEARCH_MIN, usePlayerSearch } from '@/features/player';
import { apiUrl } from '@/shared/config';
import { agreeAll } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Avatar, Button, Icon, Panel, TextField, useDebouncedValue } from '@/shared/ui';

import {
  sideSize,
  withGuest,
  withPlayer,
  type PickedPlayer,
  type SideDraft,
} from '../model/newMatch';

/**
 * One side of "Nouveau match" (US-14, #33): who played on it. Players with the app are found by
 * a search (a part of the name, or a handle); players without it are added as guests by name
 * (US-12). The count shows against the format, so the captain sees when the side is complete.
 */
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
  const search = usePlayerSearch(useDebouncedValue(query));
  const size = sideSize(side);
  const full = size >= maxPlayers;
  const picked = new Set(side.players.map((player) => player.id));
  const results = (search.data ?? []).filter(
    (player) => player.id && !picked.has(player.id) && !taken.has(player.id),
  );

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
            label="Ajouter un joueur de l’app"
            hint={`Son pseudo, son nom ou son identifiant (Zizou#K7Q), ${SEARCH_MIN} lettres minimum.`}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.trim().length >= SEARCH_MIN ? (
            <View className="gap-1.5">
              {search.isFetching && results.length === 0 ? (
                <ActivityIndicator color={colors.brand} accessibilityLabel="Recherche" />
              ) : null}
              {!search.isFetching && results.length === 0 ? (
                <Text className="font-body text-sm text-ink-muted">
                  Personne trouvé. Pas sur l’app ? Ajoute-le comme invité.
                </Text>
              ) : null}
              {results.map((player) => (
                <Pressable
                  key={player.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ajouter ${player.handle ?? player.displayName}`}
                  onPress={() =>
                    add({
                      id: player.id!,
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
          ) : null}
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
