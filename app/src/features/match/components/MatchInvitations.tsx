import { router } from 'expo-router';
import { View } from 'react-native';

import { PersonRow } from '@/features/friend';
import { Button, Panel, useErrorToast, useWideLayout } from '@/shared/ui';

import { useAnswerMatchInvitation, useMatchInvitations } from '../api/useMatchInvitations';
import { matchWhen, sideLabel } from '../model/matchDisplay';

/**
 * The invitations to a match the player can still answer (US-54): when and where, which side,
 * who invited them; "Je viens" puts them on the side, "Pas dispo" frees the spot. For a match
 * already played (#269), the question is whether they played it: "Oui, j’ai joué" puts them in
 * it, "Non" leaves them out; it expires after two days. Nothing when there are none.
 */
export function MatchInvitations() {
  const invitations = useMatchInvitations();
  const answer = useAnswerMatchInvitation();
  const setError = useErrorToast();
  const wide = useWideLayout();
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
    <Panel title="Invitations à un match" hint="Une place t’attend">
      {list.map((invitation) => {
        const side = sideLabel(invitation.sideName, invitation.side ?? 'A');
        const by = invitation.invitedByName ?? 'Un joueur';
        return (
          <PersonRow
            key={invitation.matchId}
            name={`${invitation.played ? 'As-tu joué ce match ? ' : ''}${matchWhen(invitation.playedAt)}${invitation.location ? ` · ${invitation.location}` : ''}`}
            detail={
              invitation.played
                ? `${by} t’a mis dans ${side}${invitation.expiresAt ? ` · réponds avant ${matchWhen(invitation.expiresAt)}` : ''}`
                : `${by} t’invite · ${side}`
            }
            photoUrl={invitation.invitedByPhotoUrl}
          >
            <View className="flex-row gap-2">
              {/* #289: a cross on a phone, so both fit beside the invitation. */}
              <Button
                label={invitation.played ? 'Non' : 'Pas dispo'}
                accessibilityLabel={invitation.played ? 'Non, je n’ai pas joué' : 'Pas dispo'}
                icon={wide ? undefined : 'close'}
                iconOnly={!wide}
                variant="secondary"
                size="sm"
                disabled={answer.isPending}
                onPress={() => reply(invitation.matchId!, false)}
              />
              <Button
                label={invitation.played ? 'Oui, j’ai joué' : 'Je viens'}
                size="sm"
                disabled={answer.isPending}
                onPress={() => reply(invitation.matchId!, true)}
              />
            </View>
          </PersonRow>
        );
      })}
    </Panel>
  );
}
