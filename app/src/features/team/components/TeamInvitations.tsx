import { Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Button, Crest, Panel, useErrorToast } from '@/shared/ui';

import { useAnswerTeamInvitation, useTeamInvitations } from '../api/useTeams';
import { memberCount } from '../model/teams';

/**
 * The invitations into a team the player has not answered (#86): which team, who invited them,
 * and "Rejoindre" or "Refuser". Nothing when there are none.
 */
export function TeamInvitations() {
  const invitations = useTeamInvitations();
  const answer = useAnswerTeamInvitation();
  const setError = useErrorToast();
  const list = invitations.data ?? [];
  if (list.length === 0) return null;

  return (
    <Panel title="Invitations d’équipe" hint="Une équipe veut te compter parmi les siens">
      {list.map((invitation) => (
        // #175: the team's crest, the face of who invited being in the line under it.
        <View
          key={invitation.teamId}
          className="flex-row flex-wrap items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2"
        >
          <Crest
            name={invitation.teamName ?? ''}
            uri={apiUrl(invitation.crestUrl)}
            color={invitation.color}
            size={40}
          />
          <View className="min-w-[160px] flex-1">
            <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
              {invitation.teamName}
            </Text>
            <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
              {`${invitation.invitedByName ?? 'Une équipe'} t’invite · ${memberCount(invitation.memberCount ?? 0)}`}
            </Text>
          </View>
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
        </View>
      ))}
    </Panel>
  );
}
