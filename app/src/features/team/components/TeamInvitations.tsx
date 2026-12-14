import { Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Button, Crest, Panel, useErrorToast, useWideLayout } from '@/shared/ui';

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
  const wide = useWideLayout();
  const list = invitations.data ?? [];
  if (list.length === 0) return null;

  return (
    <Panel title="Invitations d’équipe" hint="Une équipe veut te compter parmi les siens">
      {list.map((invitation) => (
        // #175: the team's crest, the face of who invited being in the line under it.
        <View
          key={invitation.teamId}
          className="flex-row flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-canvas px-3 py-2"
        >
          <Crest
            name={invitation.teamName ?? ''}
            uri={apiUrl(invitation.crestUrl)}
            color={invitation.color}
            size={40}
          />
          <View style={{ flexBasis: 110, flexGrow: 1 }} className="min-w-0">
            {/* The team's name, never cut (#289). */}
            <Text className="font-body-semibold text-sm leading-5 text-ink">
              {invitation.teamName}
            </Text>
            <Text className="font-body text-xs text-ink-muted">
              {`${invitation.invitedByName ?? 'Une équipe'} t’invite · ${memberCount(invitation.memberCount ?? 0)}`}
            </Text>
          </View>
          {/* #289: beside the name when they fit, a cross for "Refuser" on a phone. */}
          <View className="ml-auto flex-row gap-2">
            <Button
              label="Refuser"
              accessibilityLabel={`Refuser l’invitation de ${invitation.teamName ?? ''}`}
              icon={wide ? undefined : 'close'}
              iconOnly={!wide}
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
