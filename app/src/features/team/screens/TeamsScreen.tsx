import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { GuestClaimLink, MyAvatarLink } from '@/features/account';
import { FriendPicker, PersonRow } from '@/features/friend';
import { DEFAULT_SPORT } from '@/shared/config';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import {
  Button,
  ConfirmButton,
  Notice,
  Panel,
  Screen,
  TextField,
  Title,
  type TextFieldInput,
  useErrorToast,
  ScrollAnchor,
} from '@/shared/ui';

import { useTeamGuestClaimLink } from '../api/useTeamLink';
import {
  useAddTeamGuest,
  useCancelTeamInvitation,
  useCreateTeam,
  useInviteToTeam,
  useInviteToTeamByHandle,
  useMyTeams,
  useRemoveTeamMember,
  type TeamDetails,
} from '../api/useTeams';
import { InviteLink } from '../components/InviteLink';
import { TeamInvitations } from '../components/TeamInvitations';
import { TeamRatingSummaryLine } from '../components/TeamRatingSummaryLine';
import { memberCount, takenInTeam } from '../model/teams';

/**
 * "Mes équipes" (US-07, #86): the invitations received, the teams the player belongs to with
 * their members, and for a captain the roster: invite a friend or a player by full handle (US-60),
 * share the team's invitation link (US-08), add a guest by name (US-52) and send them the link to take back their profile, take a member
 * out (US-10). Creating a team makes the player its
 * captain.
 */
export function TeamsScreen() {
  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Title subtitle="Tes équipes et leurs joueurs">Mes équipes</Title>
        </View>
        <MyAvatarLink />
      </View>
      <TeamsContent />
    </Screen>
  );
}

/** The page without its frame and title: also the "Équipes" side of "Social" on a phone (#233). */
export function TeamsContent() {
  const { colors } = useTheme();
  const teams = useMyTeams();

  return (
    <>
      <ScrollAnchor id="team-invitations">
        <TeamInvitations />
      </ScrollAnchor>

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
    </>
  );
}

function TeamPanel({ team }: { team: TeamDetails }) {
  const invite = useInviteToTeam();
  const inviteByHandle = useInviteToTeamByHandle();
  const cancel = useCancelTeamInvitation();
  const remove = useRemoveTeamMember();
  const claimLink = useTeamGuestClaimLink(team.id ?? '');
  const setError = useErrorToast();
  const captain = team.myRole === 'CAPTAIN';
  const members = team.members ?? [];
  const invited = team.invited ?? [];

  return (
    <Panel
      title={team.name ?? ''}
      hint={`${memberCount(members.length)} · ${captain ? 'Tu es capitaine' : 'Tu es membre'}`}
    >
      {/* US-53: the handle another team types to find this one, and a challenge from it. */}
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        {team.handle ? (
          <Text selectable className="font-body text-sm text-ink-muted">
            Identifiant : <Text className="font-body-semibold text-ink">{team.handle}</Text>
          </Text>
        ) : null}
        <Button
          label="Défier une équipe"
          variant="secondary"
          size="sm"
          onPress={() => router.push({ pathname: '/challenge', params: { team: team.id ?? '' } })}
        />
      </View>
      {team.id ? <TeamRatingSummaryLine teamId={team.id} /> : null}
      {members.map((member) => (
        <PersonRow
          key={member.playerId}
          name={member.displayName ?? ''}
          detail={memberDetail(member)}
          photoUrl={member.photoUrl}
          profileId={member.guest ? null : member.playerId}
        >
          {captain && member.guest ? (
            // US-52: the guest creates their account on this profile, matches and ratings included.
            <GuestClaimLink
              guestName={member.displayName ?? ''}
              make={() => claimLink.mutateAsync(member.playerId!)}
            />
          ) : null}
          {captain && member.role !== 'CAPTAIN' ? (
            // Confirmed first: "Retirer" sits next to the names and is easy to hit by mistake.
            <ConfirmButton
              label="Retirer"
              title={`Retirer ${member.displayName} ?`}
              message={`${member.displayName} ne fera plus partie de ${team.name}. Ses matchs passés restent dans son historique.${member.guest ? '' : ' Pour revenir, il faudra l’inviter à nouveau.'}`}
              confirmLabel="Retirer de l’équipe"
              variant="danger"
              size="sm"
              disabled={remove.isPending}
              onConfirm={async () =>
                setError(await remove.mutateAsync({ teamId: team.id!, playerId: member.playerId! }))
              }
            />
          ) : null}
        </PersonRow>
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
              profileId={player.playerId}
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
            Inviter un joueur
          </Text>
          <FriendPicker
            excluded={takenInTeam(team)}
            busy={invite.isPending || inviteByHandle.isPending}
            onPick={async (friend) =>
              setError(await invite.mutateAsync({ teamId: team.id!, playerId: friend.playerId! }))
            }
            onHandle={async (handle) =>
              setError(await inviteByHandle.mutateAsync({ teamId: team.id!, handle }))
            }
          />
          <AddGuest teamId={team.id!} onError={setError} />
          <InviteLink team={team} onError={setError} />
        </View>
      ) : null}
    </Panel>
  );
}

type Member = NonNullable<TeamDetails['members']>[number];

/** Under a member's name: captain, guest (no app), or their handle. */
function memberDetail(member: Member): string | null {
  if (member.role === 'CAPTAIN') return 'Capitaine';
  if (member.guest) return 'Sans l’app';
  return member.handle ? `@${member.handle}` : null;
}

/** A captain adds someone without the app by name (US-52): they join at once, no invitation. */
function AddGuest({
  teamId,
  onError,
}: {
  teamId: string;
  onError: (error: string | null) => void;
}) {
  const add = useAddTeamGuest();
  const [name, setName] = useState('');
  const input = useRef<TextFieldInput>(null);

  // The field keeps the focus, so the next guest is typed straight away.
  const submit = async () => {
    if (!name.trim()) return;
    const message = await add.mutateAsync({ teamId, name: name.trim() });
    onError(message);
    if (message === null) setName('');
    input.current?.focus();
  };

  return (
    <View className="flex-row items-end gap-2">
      <View className="flex-1">
        <TextField
          ref={input}
          label="Ou un invité, sans l’app"
          hint="Il rejoint l’équipe tout de suite, et tu le retrouves pour vos matchs."
          value={name}
          onChangeText={setName}
          submitBehavior="submit"
          onSubmitEditing={submit}
          maxLength={60}
        />
      </View>
      <Button
        label="Ajouter"
        variant="secondary"
        size="sm"
        loading={add.isPending}
        disabled={!name.trim()}
        onPress={submit}
      />
    </View>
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
