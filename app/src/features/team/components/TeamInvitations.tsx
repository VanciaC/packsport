import { apiUrl } from '@/shared/config';
import {
  Button,
  Crest,
  DeclineButton,
  Panel,
  RequestCard,
  RequestSubject,
  useErrorToast,
  ScrollAnchor,
} from '@/shared/ui';
import { anchors } from '@/shared/links';

import { useAnswerTeamInvitation, useTeamInvitations } from '../api/useTeams';
import { useNowInTeam } from './useNowInTeam';
import { memberCount } from '../model/teams';

/**
 * The invitations into a team the player has not answered (#86): which team, who invited them,
 * and "Rejoindre" or "Refuser". Nothing when there are none.
 */
export function TeamInvitations() {
  const invitations = useTeamInvitations();
  const answer = useAnswerTeamInvitation();
  const setError = useErrorToast();
  const nowInTeam = useNowInTeam();
  const list = invitations.data ?? [];
  if (list.length === 0) return null;

  return (
    <Panel title="Invitations d’équipe" hint="Une équipe veut te compter parmi les siens">
      {list.map((invitation) => (
        // #175: the team's crest, the face of who invited being in the line under it.
        <ScrollAnchor key={invitation.teamId} id={anchors.teamInvitation(invitation.teamId ?? '')}>
          <RequestCard
            decline={
              <DeclineButton
                label="Refuser"
                accessibilityLabel={`Refuser l’invitation de ${invitation.teamName ?? ''}`}
                disabled={answer.isPending}
                onPress={async () =>
                  setError(await answer.mutateAsync({ teamId: invitation.teamId!, accept: false }))
                }
              />
            }
            action={
              <Button
                label="Rejoindre"
                size="sm"
                disabled={answer.isPending}
                onPress={async () => {
                  const error = await answer.mutateAsync({
                    teamId: invitation.teamId!,
                    accept: true,
                  });
                  setError(error);
                  if (error === null) {
                    nowInTeam({
                      id: invitation.teamId!,
                      name: invitation.teamName,
                      crestUrl: invitation.crestUrl,
                      color: invitation.color,
                    });
                  }
                }}
              />
            }
          >
            <RequestSubject
              picture={
                <Crest
                  name={invitation.teamName ?? ''}
                  uri={apiUrl(invitation.crestUrl)}
                  color={invitation.color}
                  size={44}
                />
              }
              title={invitation.teamName ?? ''}
              detail={`${invitation.invitedByName ?? 'Une équipe'} t’invite · ${memberCount(invitation.memberCount ?? 0)}`}
            />
          </RequestCard>
        </ScrollAnchor>
      ))}
    </Panel>
  );
}
