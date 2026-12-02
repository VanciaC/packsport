import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { FriendPicker, PersonRow } from '@/features/friend';
import { DEFAULT_SPORT } from '@/shared/config';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Button, Notice, Panel, Screen, TextField, Title } from '@/shared/ui';

import {
  useCancelTeamInvitation,
  useCreateTeam,
  useInviteToTeam,
  useMyTeams,
  type TeamDetails,
} from '../api/useTeams';
import { TeamInvitations } from '../components/TeamInvitations';
import { memberCount, takenInTeam } from '../model/teams';

/**
 * "Mes équipes" (US-07, #86): the invitations received, the teams the player belongs to with
 * their members, and for a captain the friends invited and a way to invite more. Creating a team
 * makes the player its captain.
 */
export function TeamsScreen() {
  const { colors } = useTheme();
  const teams = useMyTeams();

  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Title subtitle="Tes équipes et leurs joueurs">Mes équipes</Title>
        </View>
        <MyAvatarLink />
      </View>

      <TeamInvitations />

      {teams.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes équipes" />
      ) : (teams.data ?? []).length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Tu n’es dans aucune équipe. Crée la tienne, ou accepte l’invitation d’un capitaine.
        </Text>
      ) : (
        (teams.data ?? []).map((team) => <TeamPanel key={team.id} team={team} />)
      )}

      <CreateTeam />
    </Screen>
  );
}

function TeamPanel({ team }: { team: TeamDetails }) {
  const invite = useInviteToTeam();
  const cancel = useCancelTeamInvitation();
  const [error, setError] = useState<string | null>(null);
  const captain = team.myRole === 'CAPTAIN';
  const members = team.members ?? [];
  const invited = team.invited ?? [];

  return (
    <Panel
      title={team.name ?? ''}
      hint={`${memberCount(members.length)} · ${captain ? 'Tu es capitaine' : 'Tu es membre'}`}
    >
      {members.map((member) => (
        <PersonRow
          key={member.playerId}
          name={member.displayName ?? ''}
          detail={
            member.role === 'CAPTAIN' ? 'Capitaine' : member.handle ? `@${member.handle}` : null
          }
          photoUrl={member.photoUrl}
        />
      ))}

      {captain && invited.length > 0 ? (
        <View className="gap-2">
          <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
            Invités, en attente
          </Text>
          {invited.map((player) => (
            <PersonRow
              key={player.playerId}
              name={player.displayName ?? ''}
              detail={agree(player.sex, 'Invité · en attente', 'Invitée · en attente')}
              photoUrl={player.photoUrl}
            >
              <Button
                label="Annuler"
                variant="secondary"
                size="sm"
                disabled={cancel.isPending}
                onPress={async () =>
                  setError(
                    await cancel.mutateAsync({ teamId: team.id!, playerId: player.playerId! }),
                  )
                }
              />
            </PersonRow>
          ))}
        </View>
      ) : null}

      {captain ? (
        <View className="gap-2">
          <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
            Inviter un ami
          </Text>
          {error ? <Notice tone="error" message={error} /> : null}
          <FriendPicker
            excluded={takenInTeam(team)}
            busy={invite.isPending}
            onPick={async (friend) =>
              setError(await invite.mutateAsync({ teamId: team.id!, playerId: friend.playerId! }))
            }
          />
        </View>
      ) : null}
    </Panel>
  );
}

function CreateTeam() {
  const create = useCreateTeam();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const message = await create.mutateAsync({ sportCode: DEFAULT_SPORT, name: name.trim() });
    setError(message);
    if (message === null) setName('');
  };

  return (
    <Panel title="Créer une équipe" hint="Tu en deviens le capitaine, puis tu invites tes amis">
      <TextField label="Nom de l’équipe" value={name} onChangeText={setName} maxLength={50} />
      {error ? <Notice tone="error" message={error} /> : null}
      <View className="self-start">
        <Button
          label="Créer l’équipe"
          onPress={submit}
          loading={create.isPending}
          disabled={name.trim().length === 0}
        />
      </View>
    </Panel>
  );
}
