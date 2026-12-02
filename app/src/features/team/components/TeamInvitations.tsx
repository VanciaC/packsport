import { useState } from 'react';
import { View } from 'react-native';

import { PersonRow } from '@/features/friend';
import { Button, Notice, Panel } from '@/shared/ui';

import { useAnswerTeamInvitation, useTeamInvitations } from '../api/useTeams';
import { memberCount } from '../model/teams';

/**
 * The invitations into a team the player has not answered (#86): which team, who invited them,
 * and "Rejoindre" or "Refuser". Nothing when there are none.
 */
export function TeamInvitations() {
  const invitations = useTeamInvitations();
  const answer = useAnswerTeamInvitation();
  const [error, setError] = useState<string | null>(null);
  const list = invitations.data ?? [];
  if (list.length === 0) return null;

  return (
    <Panel title="Invitations d’équipe" hint="Un capitaine veut te compter parmi les siens">
      {error ? <Notice tone="error" message={error} /> : null}
      {list.map((invitation) => (
        <PersonRow
          key={invitation.teamId}
          name={invitation.teamName ?? ''}
          detail={`${invitation.invitedByName ?? 'Un capitaine'} t’invite · ${memberCount(invitation.memberCount ?? 0)}`}
          photoUrl={invitation.invitedByPhotoUrl}
        >
          <View className="flex-row gap-2">
            <Button
              label="Refuser"
              variant="secondary"
              size="sm"
              disabled={answer.isPending}
              onPress={async () =>
                setError(await answer.mutateAsync({ teamId: invitation.teamId!, accept: false }))
              }
            />
            <Button
              label="Rejoindre"
              size="sm"
              disabled={answer.isPending}
              onPress={async () =>
                setError(await answer.mutateAsync({ teamId: invitation.teamId!, accept: true }))
              }
            />
          </View>
        </PersonRow>
      ))}
    </Panel>
  );
}
