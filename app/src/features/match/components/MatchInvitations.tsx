import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PersonRow } from '@/features/friend';
import { Button, Notice, Panel } from '@/shared/ui';

import { useAnswerMatchInvitation, useMatchInvitations } from '../api/useMatchInvitations';
import { matchWhen, sideLabel } from '../model/matchDisplay';

/**
 * The invitations to a match the player can still answer (US-54): when and where, which side,
 * who invited them; "Je viens" puts them on the side, "Pas dispo" frees the spot. Nothing when
 * there are none.
 */
export function MatchInvitations() {
  const invitations = useMatchInvitations();
  const answer = useAnswerMatchInvitation();
  const [error, setError] = useState<string | null>(null);
  const list = invitations.data ?? [];
  if (list.length === 0) return null;

  const reply = async (matchId: string, accept: boolean) => {
    const message = await answer.mutateAsync({ matchId, accept });
    setError(message);
    if (message === null && accept) {
      router.push({ pathname: '/match', params: { id: matchId } });
    }
  };

  return (
    <Panel title="Invitations à un match" hint="Un ami te garde une place">
      {error ? <Notice tone="error" message={error} /> : null}
      {list.map((invitation) => (
        <PersonRow
          key={invitation.matchId}
          name={`${matchWhen(invitation.playedAt)}${invitation.location ? ` · ${invitation.location}` : ''}`}
          detail={`${invitation.invitedByName ?? 'Un ami'} t’invite · ${sideLabel(invitation.sideName, invitation.side ?? 'A')}`}
          photoUrl={invitation.invitedByPhotoUrl}
        >
          <View className="flex-row gap-2">
            <Button
              label="Pas dispo"
              variant="secondary"
              size="sm"
              disabled={answer.isPending}
              onPress={() => reply(invitation.matchId!, false)}
            />
            <Button
              label="Je viens"
              size="sm"
              disabled={answer.isPending}
              onPress={() => reply(invitation.matchId!, true)}
            />
          </View>
        </PersonRow>
      ))}
    </Panel>
  );
}
