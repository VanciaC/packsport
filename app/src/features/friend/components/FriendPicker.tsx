import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Button, TextField } from '@/shared/ui';

import { useFriends, type Friend } from '../api/useFriends';
import { pickableFriends } from '../model/friends';
import { PersonRow } from './PersonRow';

/** Past this many friends, a field filters them; a few are shown at once. */
const FILTER_FROM = 6;
const SHOWN = 8;

/**
 * Pick a friend to invite into a team or a match (#86): only friends can be invited. The ones
 * already in or invited are left out. Without friends, a way to the friends screen.
 */
export function FriendPicker({
  excluded,
  onPick,
  busy = false,
  action = 'Inviter',
}: {
  excluded: ReadonlySet<string>;
  onPick: (friend: Friend) => void;
  busy?: boolean;
  /** The button's label. */
  action?: string;
}) {
  const { colors } = useTheme();
  const friends = useFriends();
  const [query, setQuery] = useState('');
  const all = friends.data?.friends ?? [];
  const offered = pickableFriends(all, query, excluded);

  if (friends.isPending) {
    return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes amis" />;
  }
  if (all.length === 0) {
    return (
      <View className="gap-2">
        <Text className="font-body text-sm text-ink-muted">
          Tu ne peux inviter que tes amis, et tu n’en as pas encore.
        </Text>
        <View className="self-start">
          <Button
            label="Ajouter des amis"
            variant="secondary"
            size="sm"
            onPress={() => router.push('/friends')}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="gap-2">
      {all.length > FILTER_FROM ? (
        <TextField
          label="Chercher parmi tes amis"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : null}
      {offered.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          {query.trim() ? 'Aucun ami trouvé.' : 'Tous tes amis sont déjà là ou invités.'}
        </Text>
      ) : (
        offered.slice(0, SHOWN).map((friend) => (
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
    </View>
  );
}
