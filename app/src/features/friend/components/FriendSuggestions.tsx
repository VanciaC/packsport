import { Text } from 'react-native';

import { Button, Panel, useErrorToast } from '@/shared/ui';

import { useAddFriend, useFriendSuggestions } from '../api/useFriends';
import { metText } from '../model/friends';
import { PersonRow } from './PersonRow';
import { useNowFriends } from './useNowFriends';

/**
 * #358: the players met in matches, played with or against, not friends yet: the most matches in
 * common first. The photo and the name open their profile; "Demander" asks them as a friend.
 * Nothing before a first match played.
 */
export function FriendSuggestions() {
  const suggestions = useFriendSuggestions();
  // #357: if they had asked too, they are friends at once: say so.
  const add = useAddFriend(useNowFriends());
  const setError = useErrorToast();
  const list = suggestions.data ?? [];
  if (list.length === 0) return null;

  return (
    <Panel title="Joueurs rencontrés" hint="Ils ont joué avec ou contre toi : retrouve leur profil">
      {list.map((player) => (
        <PersonRow
          key={player.playerId}
          name={player.displayName ?? ''}
          detail={metText(player)}
          photoUrl={player.photoUrl}
          profileId={player.playerId}
        >
          <Button
            label="Demander"
            size="sm"
            accessibilityLabel={`Demander ${player.displayName ?? ''} en ami`}
            disabled={add.isPending}
            onPress={async () => setError(await add.mutateAsync(player.playerId!))}
          />
        </PersonRow>
      ))}
      <Text className="font-body text-xs text-ink-muted">
        Une fois ta demande acceptée, tu pourras l’ajouter directement à tes matchs.
      </Text>
    </Panel>
  );
}
