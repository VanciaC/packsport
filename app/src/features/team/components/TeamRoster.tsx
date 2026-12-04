import { useRef, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { FriendPicker, PersonRow } from '@/features/friend';
import { positionLabel } from '@/features/sport';
import { agree } from '@/shared/grammar';
import {
  Button,
  ConfirmButton,
  Panel,
  TextField,
  type TextFieldInput,
  useErrorToast,
} from '@/shared/ui';

import { useChangeRole, useHandOver } from '../api/useTeamManagement';
import {
  useAddTeamGuest,
  useCancelTeamInvitation,
  useInviteToTeam,
  useInviteToTeamByHandle,
  useRemoveTeamMember,
  type TeamDetails,
} from '../api/useTeams';
import { managerCount, manages, roleLabel, sortRoster } from '../model/teamPage';
import { memberCount, takenInTeam } from '../model/teams';

import { GuestLinkModal } from './GuestLinkModal';
import { InviteLink } from './InviteLink';

type Member = NonNullable<TeamDetails['members']>[number];

/**
 * A team's roster (US-10): the captain, then the managers ("responsables"), then the players and
 * the guests. Read only on the team's page; in "Gérer", each row opens its actions: the captain
 * names or demotes a manager and hands the armband over; the captain and the managers take a
 * member out and send a guest the link to take back their profile (US-52).
 */
export function TeamRoster({
  team,
  manage = false,
  action,
}: {
  team: TeamDetails;
  manage?: boolean;
  /** At the end of the title: "Gérer" for those who may. */
  action?: ReactNode;
}) {
  const members = sortRoster(team.members ?? []);
  const managers = managerCount(members);
  const [guest, setGuest] = useState<Member | null>(null);

  return (
    <Panel
      title={manage ? 'Dans l’équipe' : 'Effectif'}
      action={action}
      hint={`${memberCount(members.length)}${managers > 0 ? ` · ${managers} responsable${managers > 1 ? 's' : ''}` : ''}`}
    >
      <View className="gap-2">
        {members.map((member) => (
          <MemberRow
            key={member.playerId}
            team={team}
            member={member}
            manage={manage}
            onGuestLink={() => setGuest(member)}
          />
        ))}
      </View>
      <GuestLinkModal teamId={team.id ?? ''} guest={guest} onClose={() => setGuest(null)} />
    </Panel>
  );
}

/**
 * Under a member's name: their position as their card shows it (US-03), then "Sans l'app" for a
 * guest or their handle. The role has its own pill.
 */
function memberDetail(member: Member): string | null {
  const parts = [
    member.position ? positionLabel(member.position) : null,
    member.guest ? 'Sans l’app' : member.handle ? `@${member.handle}` : null,
  ];
  return parts.filter(Boolean).join(' · ') || null;
}

function MemberRow({
  team,
  member,
  manage,
  onGuestLink,
}: {
  team: TeamDetails;
  member: Member;
  manage: boolean;
  onGuestLink: () => void;
}) {
  const [open, setOpen] = useState(false);
  const iAmCaptain = team.myRole === 'CAPTAIN';
  const name = member.displayName ?? '';
  // US-52: the captain and the managers reach a guest's link from the roster, on the page too.
  const guestLink = Boolean(member.guest) && manages(team.myRole);
  // What the viewer may do to this member: nothing to the captain, nothing to a manager unless
  // they are the captain.
  const actionable =
    manage && member.role !== 'CAPTAIN' && (iAmCaptain || member.role !== 'MANAGER');

  return (
    <View className="gap-2">
      <PersonRow
        name={name}
        detail={memberDetail(member)}
        photoUrl={member.photoUrl}
        profileId={member.guest ? null : member.playerId}
        onPress={guestLink ? onGuestLink : undefined}
        pressLabel={`Lien de récupération de ${name}`}
      >
        {guestLink ? (
          <Button label="Lien" icon="share" variant="secondary" size="sm" onPress={onGuestLink} />
        ) : null}
        {member.role === 'CAPTAIN' ? <RolePill role="CAPTAIN" /> : null}
        {member.role === 'MANAGER' ? <RolePill role="MANAGER" /> : null}
        {actionable ? (
          <Button
            label={open ? 'Fermer' : 'Options'}
            variant="secondary"
            size="sm"
            onPress={() => setOpen(!open)}
          />
        ) : null}
      </PersonRow>
      {actionable && open ? (
        <MemberActions team={team} member={member} captain={iAmCaptain} />
      ) : null}
    </View>
  );
}

/** "Capitaine" in yellow, "Responsable" in the brand's soft colour. */
function RolePill({ role }: { role: 'CAPTAIN' | 'MANAGER' }) {
  const captain = role === 'CAPTAIN';
  return (
    <View className={`rounded-full px-2 py-0.5 ${captain ? 'bg-highlight' : 'bg-raised'}`}>
      <Text
        className={`font-body-bold text-[10px] uppercase tracking-wider ${captain ? 'text-on-highlight' : 'text-brand'}`}
      >
        {roleLabel(role)}
      </Text>
    </View>
  );
}

function MemberActions({
  team,
  member,
  captain,
}: {
  team: TeamDetails;
  member: Member;
  captain: boolean;
}) {
  const role = useChangeRole();
  const handOver = useHandOver();
  const remove = useRemoveTeamMember();
  const setError = useErrorToast();
  const name = member.displayName ?? '';
  const ids = { teamId: team.id!, playerId: member.playerId! };

  return (
    <View className="ml-4 flex-row flex-wrap gap-2 border-l-2 border-line pl-3">
      {captain && !member.guest && member.role === 'MEMBER' ? (
        <ConfirmButton
          label="Nommer responsable"
          icon="shield"
          title={`${name} responsable ?`}
          message={`${name} gérera l’équipe avec toi : membres, invitations, blason, nom et couleur. Toi seul nommes les responsables, passes le brassard et peux supprimer l’équipe.`}
          confirmLabel="Nommer responsable"
          variant="secondary"
          size="sm"
          disabled={role.isPending}
          onConfirm={async () => setError(await role.mutateAsync({ ...ids, role: 'MANAGER' }))}
        />
      ) : null}
      {captain && member.role === 'MANAGER' ? (
        <Button
          label="Retirer le rôle de responsable"
          variant="secondary"
          size="sm"
          disabled={role.isPending}
          onPress={async () => setError(await role.mutateAsync({ ...ids, role: 'MEMBER' }))}
        />
      ) : null}
      {captain && !member.guest ? (
        <ConfirmButton
          label="Passer le brassard"
          title={`${name} capitaine ?`}
          message={`${name} devient le capitaine de ${team.name}. Tu restes dans l’équipe comme responsable, et tu pourras la quitter.`}
          confirmLabel="Passer le brassard"
          variant="secondary"
          size="sm"
          disabled={handOver.isPending}
          onConfirm={async () => setError(await handOver.mutateAsync(ids))}
        />
      ) : null}
      {/* Confirmed first: taking someone out is easy to hit by mistake. */}
      <ConfirmButton
        label="Retirer de l’équipe"
        title={`Retirer ${name} ?`}
        message={`${name} ne fera plus partie de ${team.name}. Ses matchs passés restent dans son historique.${member.guest ? '' : ' Pour revenir, il faudra l’inviter à nouveau.'}`}
        confirmLabel="Retirer de l’équipe"
        variant="danger"
        size="sm"
        disabled={remove.isPending}
        onConfirm={async () => setError(await remove.mutateAsync(ids))}
      />
    </View>
  );
}

/**
 * Who is invited and has not answered yet (#86), for the captain and the managers: apart from the
 * roster, so it reads at once who is in the team and who is not yet. Nothing when nobody waits.
 */
export function PendingInvites({ team }: { team: TeamDetails }) {
  const cancel = useCancelTeamInvitation();
  const setError = useErrorToast();
  const invited = team.invited ?? [];
  if (invited.length === 0) return null;

  return (
    <Panel
      title="En attente de réponse"
      hint={`${invited.length} invitation${invited.length > 1 ? 's' : ''} envoyée${invited.length > 1 ? 's' : ''}, pas encore dans l’équipe`}
    >
      <View className="gap-2">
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
                setError(await cancel.mutateAsync({ teamId: team.id!, playerId: player.playerId! }))
              }
            />
          </PersonRow>
        ))}
      </View>
    </Panel>
  );
}

/**
 * Inviting into the team, for its captain and managers: a friend, a player by full handle
 * (US-60), a guest by name who joins at once (US-52), or anyone through the team's link (US-08).
 */
export function TeamInvites({ team }: { team: TeamDetails }) {
  const invite = useInviteToTeam();
  const inviteByHandle = useInviteToTeamByHandle();
  const setError = useErrorToast();

  return (
    <Panel title="Inviter" hint="Un ami, un joueur par son identifiant, ou quelqu’un sans l’app">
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
    </Panel>
  );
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
