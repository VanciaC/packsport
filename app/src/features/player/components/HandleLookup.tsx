import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { TextField } from '@/shared/ui';

import { usePlayerByHandle, type FoundPlayer } from '../api/usePlayerByHandle';

/**
 * Reach a player who is not a friend by their full handle (US-60): the field shows them only once
 * the handle is complete and exact, never a list of every "Hugo". The caller draws the player
 * found and the action on them.
 */
export function HandleLookup({
  label = 'Par son identifiant complet',
  children,
}: {
  label?: string;
  /** The player found; `clear` empties the field once the action is done. */
  children: (player: FoundPlayer, clear: () => void) => ReactNode;
}) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const found = usePlayerByHandle(text);

  return (
    <View className="gap-2">
      <TextField
        label={label}
        hint="Son pseudo ou son nom, puis # et les 3 caractères de son tag : Hugo#K7Q."
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {found.handle === null ? null : found.isFetching ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Recherche" />
      ) : found.data ? (
        children(found.data, () => setText(''))
      ) : (
        <Text className="font-body text-sm text-ink-muted">
          Personne n’a l’identifiant {found.handle}. Vérifie le tag.
        </Text>
      )}
    </View>
  );
}
