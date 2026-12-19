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
  ScrollAnchor,
} from '@/shared/ui';
import { anchors } from '@/shared/links';

import { useAnswerMatchInvitation, type useMatchInvitations } from '../api/useMatchInvitations';
import { matchWhen, sideLabel } from '../model/matchDisplay';

/**
 * The invitations to a match the player can still answer (US-54): when and where, which side,
 * who invited them; "Je viens" puts them on the side, "Pas dispo" frees the spot. For a match
 * already played (#269), the question is whether they played it: "Oui, j’ai joué" puts them in
 * it, "Non" leaves them out; it expires after two days. The page shows each kind in its own tab.
 */
export function MatchInvitations({
  invitations,
  played = false,
}: {
  invitations: NonNullable<ReturnType<typeof useMatchInvitations>['data']>;
  /** They are about matches already played; else about matches to come. */
  played?: boolean;
}) {
  const answer = useAnswerMatchInvitation();
  const setError = useErrorToast();

  const reply = async (matchId: string, accept: boolean) => {
    const message = await answer.mutateAsync({ matchId, accept });
    setError(message);
    if (message === null && accept) {
      router.push({ pathname: '/match', params: { id: matchId } });
    }
  };

  return (
    <Panel
      title={played ? 'As-tu joué ce match ?' : 'Invitations à un match'}
      hint={
        played
          ? 'Un joueur t’a mis dans un match déjà joué. Réponds pour qu’il compte pour toi.'
          : 'Une place t’attend dans un match à venir.'
      }
    >
      {invitations.map((invitation) => {
        const side = sideLabel(invitation.sideName, invitation.side ?? 'A');
        const by = invitation.invitedByName ?? 'Un joueur';
        return (
          // #393: a push or a row about this invitation opens the page at it.
          <ScrollAnchor
            key={invitation.matchId}
            id={anchors.matchInvitation(invitation.matchId ?? '')}
          >
            <RequestCard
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
                detail={
                  invitation.played ? `${by} t’a mis dans ${side}` : `${by} t’invite · ${side}`
                }
              />
            </RequestCard>
          </ScrollAnchor>
        );
      })}
    </Panel>
  );
}
