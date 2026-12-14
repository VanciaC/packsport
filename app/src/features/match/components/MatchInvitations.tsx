import { router } from 'expo-router';
import { apiUrl } from '@/shared/config';
import {
  Avatar,
  Button,
  DeclineButton,
  Panel,
  RequestCard,
  RequestSubject,
  useErrorToast,
} from '@/shared/ui';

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
          <RequestCard
            key={invitation.matchId}
            tag={invitation.played ? 'As-tu joué ?' : 'Invitation'}
            aside={
              invitation.played && invitation.expiresAt
                ? `Réponds avant ${matchWhen(invitation.expiresAt)}`
                : null
            }
            decline={
              <DeclineButton
                label={invitation.played ? 'Non' : 'Pas dispo'}
                accessibilityLabel={invitation.played ? 'Non, je n’ai pas joué' : 'Pas dispo'}
                disabled={answer.isPending}
                onPress={() => reply(invitation.matchId!, false)}
              />
            }
            action={
              <Button
                label={invitation.played ? 'Oui, j’ai joué' : 'Je viens'}
                size="sm"
                disabled={answer.isPending}
                onPress={() => reply(invitation.matchId!, true)}
              />
            }
          >
            <RequestSubject
              picture={
                <Avatar name={by} photoUri={apiUrl(invitation.invitedByPhotoUrl)} size={44} />
              }
              title={`${matchWhen(invitation.playedAt)}${invitation.location ? ` · ${invitation.location}` : ''}`}
              detail={invitation.played ? `${by} t’a mis dans ${side}` : `${by} t’invite · ${side}`}
            />
          </RequestCard>
        );
      })}
    </Panel>
  );
}
