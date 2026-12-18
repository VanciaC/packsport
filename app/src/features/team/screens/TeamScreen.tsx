import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { apiUrl } from '@/shared/config';
import { teamColor, useTheme } from '@/shared/theme';
import {
  BackButton,
  Button,
  Columns,
  ConfirmButton,
  FacePile,
  Notice,
  PageHeader,
  Screen,
  Title,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';

import { useLeaveTeam } from '../api/useTeamManagement';
import { useMyTeams, type TeamDetails } from '../api/useTeams';
import { EditableCrest, useCrestEditor } from '../components/CrestEditor';
import { PendingInvites, TeamInvites, TeamRoster } from '../components/TeamRoster';
import { DeleteTeam, TeamSettings } from '../components/TeamSettings';
import { TeamStatsPanel } from '../components/TeamStatsPanel';
import { manages, roleLabel } from '../model/teamPage';
import { memberCount } from '../model/teams';

type PageView = 'team' | 'manage';

/** Opens the team's page, or its "Gérer" side. */
function go(teamId: string, view: PageView) {
  router.setParams({ id: teamId, view: view === 'manage' ? 'manage' : undefined });
}

/**
 * A team's page (US-11), opened from "Mes équipes", for its members only (the team comes from the
 * player's own teams). On top, the team as one block: crest, name, role, faces, and for its
 * captain and managers a gear, "Gérer", next to the name, and a crest they tap to change (#175).
 *
 * - The team: its season (record, form, scorers, men of the match, latest matches, collective
 *   rating) and its roster, read only; leaving it at the bottom.
 * - "Gérer" (`view=manage`): on the left the team itself, its look (crest, name, colour) and who
 *   is in it with each member's actions; on the right who is not in it yet, the invitations
 *   waiting and how to invite, then for the captain deleting the team (US-07, US-10).
 */
export function TeamScreen() {
  const { colors } = useTheme();
  const { id = '', view } = useLocalSearchParams<{ id?: string; view?: string }>();
  const teams = useMyTeams();
  const team = (teams.data ?? []).find((candidate) => candidate.id === id);
  const managing = view === 'manage' && manages(team?.myRole);

  const header = (title: string) => (
    <PageHeader
      leading={
        managing ? (
          <BackButton label="Retour à l’équipe" onPress={() => go(id, 'team')} />
        ) : (
          <BackButton fallback="/teams" />
        )
      }
      action={<MyAvatarLink />}
    >
      <Title>{title}</Title>
    </PageHeader>
  );

  if (teams.isPending) {
    return (
      <Screen insideTabs>
        {header('Équipe')}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de l’équipe" />
      </Screen>
    );
  }
  if (!team) {
    return (
      <Screen insideTabs>
        {header('Équipe')}
        <Notice tone="error" message="Cette équipe n’existe plus, ou tu n’en fais plus partie." />
      </Screen>
    );
  }
  return <TeamPage team={team} managing={managing} header={header} />;
}

function TeamPage({
  team,
  managing,
  header,
}: {
  team: TeamDetails;
  managing: boolean;
  header: (title: string) => ReactNode;
}) {
  const editor = useCrestEditor(team);
  const canManage = manages(team.myRole);
  const captain = team.myRole === 'CAPTAIN';
  const editCrest = canManage ? editor.choose : undefined;

  return (
    <Screen insideTabs>
      {header(managing ? 'Gérer l’équipe' : 'Mon équipe')}
      <TeamHero team={team} managing={managing} onEditCrest={editCrest} />
      {managing ? (
        // Left, the team itself: its look, then who is in it. Right, who is not in it yet: the
        // invitations waiting, how to invite; deleting the team at the very end.
        <Columns>
          <>
            <TeamSettings team={team} onEditCrest={editor.choose} />
            <TeamRoster team={team} manage />
          </>
          <>
            <PendingInvites team={team} />
            <TeamInvites team={team} />
            {captain ? <DeleteTeam team={team} /> : null}
          </>
        </Columns>
      ) : (
        <Columns>
          <TeamStatsPanel teamId={team.id!} />
          <>
            {/* #289: no "Gérer" here, the header has it already. */}
            <TeamRoster team={team} />
            <LeaveTeam team={team} />
          </>
        </Columns>
      )}
      {editor.modal}
    </Screen>
  );
}

/**
 * The team as one block: a band of its colour, its crest (tapped to change by those who may),
 * its name and handle with the gear next to it, the player's role and the faces; "Organiser un match" (#352) on the
 * right.
 */
function TeamHero({
  team,
  managing,
  onEditCrest,
}: {
  team: TeamDetails;
  managing: boolean;
  onEditCrest?: () => void;
}) {
  const { colors } = useTheme();
  const swatch = teamColor(team.color);
  const canManage = manages(team.myRole);
  const members = team.members ?? [];
  const captain = team.myRole === 'CAPTAIN';
  const wide = useWideLayout();

  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-surface">
      <View style={{ height: 8, backgroundColor: swatch?.fill ?? colors.brand }} />
      <View className="gap-4 p-5">
        <View className="flex-row items-center gap-4">
          <EditableCrest team={team} size={wide ? 88 : 56} onEdit={onEditCrest} />
          <View className="min-w-0 flex-1 gap-1.5">
            {/* The whole name, on as many lines as it needs (30 characters at most). */}
            <Text
              className={`font-display-bold uppercase text-ink ${wide ? 'text-3xl leading-9' : 'text-2xl leading-7'}`}
            >
              {team.name}
            </Text>
            {/* #289: the role and the handle on one line under the name. */}
            <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
              <Text
                className={`rounded-full px-2 font-body-bold text-[10px] uppercase leading-5 tracking-wider ${
                  captain
                    ? 'bg-highlight text-on-highlight'
                    : canManage
                      ? 'bg-raised text-brand'
                      : 'bg-raised text-ink-muted'
                }`}
              >
                {`Tu es ${roleLabel(team.myRole).toLowerCase()}`}
              </Text>
              <Text selectable className="font-body text-xs text-ink-muted">
                {team.handle}
              </Text>
            </View>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <FacePile
            faces={members.map((member) => ({
              id: member.playerId,
              name: member.displayName ?? '?',
              photoUri: apiUrl(member.photoUrl),
            }))}
            max={8}
            size={28}
          />
          <Text className="font-body text-xs text-ink-muted">{memberCount(members.length)}</Text>
        </View>
        {/* The actions under the name, so it keeps the whole width. */}
        {managing ? null : (
          // #289: side by side, the same width, on one line whatever the phone.
          <View className="flex-row gap-2">
            {canManage ? (
              <View className="flex-1">
                <Button
                  label={wide ? 'Gérer l’équipe' : 'Gérer'}
                  icon="settings"
                  size="sm"
                  onPress={() => go(team.id!, 'manage')}
                />
              </View>
            ) : null}
            <View className="flex-1">
              <Button
                label={wide ? 'Organiser un match' : 'Organiser'}
                accessibilityLabel="Organiser un match contre une autre équipe"
                icon="shield"
                variant="secondary"
                size="sm"
                onPress={() =>
                  router.push({ pathname: '/challenge', params: { team: team.id ?? '' } })
                }
              />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

/** A member leaves the team (US-10); the captain hands the armband over first. */
function LeaveTeam({ team }: { team: TeamDetails }) {
  const leave = useLeaveTeam();
  const setError = useErrorToast();
  const captain = team.myRole === 'CAPTAIN';

  return (
    <View className="flex-row flex-wrap items-center justify-between gap-3 px-1">
      <Text className="flex-1 font-body text-xs text-ink-muted" style={{ minWidth: 200 }}>
        {captain
          ? 'Pour quitter l’équipe, passe d’abord le brassard à un autre membre (Gérer).'
          : 'Tu gardes tes matchs passés avec l’équipe.'}
      </Text>
      <ConfirmButton
        label="Quitter l’équipe"
        icon="logout"
        title={`Quitter ${team.name} ?`}
        message="Tu ne feras plus partie de l’équipe. Tes matchs passés restent dans ton historique. Pour revenir, il faudra une nouvelle invitation."
        confirmLabel="Quitter l’équipe"
        variant="danger"
        size="sm"
        disabled={captain}
        loading={leave.isPending}
        onConfirm={async () => {
          const message = await leave.mutateAsync({ teamId: team.id! });
          setError(message);
          if (message === null) router.replace('/teams');
        }}
      />
    </View>
  );
}
