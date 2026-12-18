import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { teamColor, useTheme } from '@/shared/theme';
import { Button, Crest, FacePile, Icon, zoomFrom } from '@/shared/ui';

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
 * One team in "Mes équipes" (US-11): a band of its colour, then its crest, name, my role and
 * handle, which open the team's page (the chevron says so); its players' faces, its record and
 * form; then "Gérer" for its captain and managers and "Organiser" (a match, #352), side by side (#289: no more
 * "Voir l'équipe" button repeating the header, nor buttons on two lines).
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
      <View className="gap-3 p-4">
        <Pressable
          onPress={(event) => {
            zoomFrom(event);
            open();
          }}
          accessibilityRole="link"
          accessibilityLabel={`Voir ${team.name}, tu es ${roleLabel(team.myRole).toLowerCase()}`}
          className="flex-row items-center gap-3 rounded-xl active:opacity-70"
        >
          <Crest name={team.name ?? ''} uri={apiUrl(team.crestUrl)} color={team.color} size={52} />
          <View className="min-w-0 flex-1 gap-1">
            {/* Never cut (#289): a long name wraps. */}
            <Text className="font-display-bold text-xl uppercase leading-6 text-ink">
              {team.name}
            </Text>
            {/* The role under the name, not beside it: the name keeps the card's width. */}
            <View className="flex-row items-center gap-2">
              <Text
                className={`rounded-full px-2 font-body-bold text-[10px] uppercase leading-5 tracking-wider ${
                  captain
                    ? 'bg-highlight text-on-highlight'
                    : canManage
                      ? 'bg-raised text-brand'
                      : 'bg-raised text-ink-muted'
                }`}
              >
                {roleLabel(team.myRole)}
              </Text>
              <Text
                numberOfLines={1}
                className="min-w-0 flex-shrink font-body text-xs text-ink-muted"
              >
                {team.handle}
              </Text>
            </View>
          </View>
          <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
        </Pressable>

        <View className="flex-row flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <View className="flex-row items-center gap-2">
            <FacePile
              faces={members.map((member) => ({
                id: member.playerId,
                name: member.displayName ?? '?',
                photoUri: apiUrl(member.photoUrl),
              }))}
              max={6}
              size={28}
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

        {/* Side by side, the same width: one line, whatever the phone. */}
        <View className="flex-row gap-2">
          {canManage ? (
            <View className="flex-1">
              <Button
                label="Gérer"
                icon="settings"
                variant="secondary"
                size="xs"
                onPress={() => openTeam(team.id ?? '', true)}
              />
            </View>
          ) : null}
          <View className="flex-1">
            <Button
              label="Organiser"
              accessibilityLabel={`Organiser un match avec ${team.name}`}
              icon="shield"
              variant="secondary"
              size="xs"
              onPress={() =>
                router.push({ pathname: '/challenge', params: { team: team.id ?? '' } })
              }
            />
          </View>
        </View>
      </View>
    </View>
  );
}
