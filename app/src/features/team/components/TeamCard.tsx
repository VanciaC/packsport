import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { teamColor, useTheme } from '@/shared/theme';
import { Button, Crest, FacePile } from '@/shared/ui';

import { useTeamStats } from '../api/useTeamManagement';
import type { TeamDetails } from '../api/useTeams';
import { manages, recordLine, roleLabel } from '../model/teamPage';
import { memberCount } from '../model/teams';

import { FormStrip } from './FormStrip';

/** Opens a team's page (US-11), or its "Gérer" side. */
export function openTeam(teamId: string, manage = false) {
  router.push({
    pathname: '/team',
    params: manage ? { id: teamId, view: 'manage' } : { id: teamId },
  });
}

/**
 * One team in "Mes équipes" (US-11): a band of its colour, its crest, name and handle, my role,
 * its players' faces, its record and form; "Voir l'équipe", and "Gérer" for its captain and
 * managers. Its crest and name open the team's page too.
 */
export function TeamCard({ team }: { team: TeamDetails }) {
  const { colors } = useTheme();
  const stats = useTeamStats(team.id).data;
  const captain = team.myRole === 'CAPTAIN';
  const canManage = manages(team.myRole);
  const members = team.members ?? [];
  const swatch = teamColor(team.color);
  const record = stats ? recordLine(stats) : null;
  const open = () => openTeam(team.id ?? '');

  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-surface">
      <View style={{ height: 6, backgroundColor: swatch?.fill ?? colors.brand }} />
      <View className="gap-4 p-4">
        <Pressable
          onPress={open}
          accessibilityRole="link"
          accessibilityLabel={`${team.name}, tu es ${roleLabel(team.myRole).toLowerCase()}`}
          className="flex-row items-center gap-3"
        >
          <Crest name={team.name ?? ''} uri={apiUrl(team.crestUrl)} color={team.color} size={56} />
          <View className="min-w-0 flex-1 gap-0.5">
            {/* Never cut (#289): a long name wraps. */}
            <Text className="font-display-bold text-xl uppercase leading-6 text-ink">
              {team.name}
            </Text>
            <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
              {team.handle}
            </Text>
          </View>
          <View className={`rounded-full px-2.5 py-1 ${captain ? 'bg-highlight' : 'bg-raised'}`}>
            <Text
              className={`font-body-bold text-[11px] uppercase tracking-wider ${captain ? 'text-on-highlight' : canManage ? 'text-brand' : 'text-ink-muted'}`}
            >
              {roleLabel(team.myRole)}
            </Text>
          </View>
        </Pressable>

        <View className="flex-row flex-wrap items-center justify-between gap-3">
          <View className="flex-row items-center gap-2">
            <FacePile
              faces={members.map((member) => ({
                id: member.playerId,
                name: member.displayName ?? '?',
                photoUri: apiUrl(member.photoUrl),
              }))}
              max={6}
              size={32}
            />
            <Text className="font-body text-xs text-ink-muted">{memberCount(members.length)}</Text>
          </View>
          {record ? (
            <View className="items-end gap-1">
              <FormStrip form={stats?.form ?? []} size="sm" />
              <Text className="font-body-semibold text-xs text-ink-muted">{record}</Text>
            </View>
          ) : (
            <Text className="font-body text-xs text-ink-muted">Pas encore de match</Text>
          )}
        </View>

        <View className="flex-row flex-wrap gap-2">
          <Button label="Voir l’équipe" icon="team" size="sm" onPress={open} />
          {canManage ? (
            <Button
              label="Gérer"
              icon="settings"
              variant="secondary"
              size="sm"
              onPress={() => openTeam(team.id ?? '', true)}
            />
          ) : null}
          <Button
            label="Défier une autre équipe"
            icon="shield"
            variant="secondary"
            size="sm"
            onPress={() => router.push({ pathname: '/challenge', params: { team: team.id ?? '' } })}
          />
        </View>
      </View>
    </View>
  );
}
