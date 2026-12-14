import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon, Panel, type IconName, zoomFrom } from '@/shared/ui';

import { useTeamStats, type TeamStats } from '../api/useTeamManagement';
import {
  goalDifference,
  matchDay,
  playedCount,
  resultWord,
  type MatchResult,
} from '../model/teamPage';

import { FormStrip } from './FormStrip';
import { TeamRatingSummaryLine } from './TeamRatingSummaryLine';

/**
 * A team's season (US-11): its record and goals as tiles, its form, its top scorers and men of
 * the match, its latest matches and its collective rating. Only the matches where a side is the
 * team count; before the first score, a word says so.
 */
export function TeamStatsPanel({ teamId }: { teamId: string }) {
  const { colors } = useTheme();
  const stats = useTeamStats(teamId);

  if (stats.isPending) {
    return (
      <Panel title="Saison">
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement des stats" />
      </Panel>
    );
  }
  const data = stats.data;
  const played = data ? playedCount(data) : 0;

  if (!data || played === 0) {
    return (
      <Panel title="Saison" hint="Les matchs joués en équipe, défis compris">
        <Text className="font-body text-sm text-ink-muted">
          Pas encore de match avec un score. Lance un défi à une autre équipe : ses résultats
          s’afficheront ici.
        </Text>
        <TeamRatingSummaryLine teamId={teamId} />
      </Panel>
    );
  }

  return (
    <Panel
      title="Saison"
      hint={`${played} match${played > 1 ? 's' : ''} joué${played > 1 ? 's' : ''} en équipe`}
    >
      <View className="flex-row gap-2">
        <Tile label="Victoires" value={data.wins ?? 0} tone="success" />
        <Tile label="Nuls" value={data.draws ?? 0} />
        <Tile label="Défaites" value={data.losses ?? 0} tone="danger" />
      </View>
      <View className="flex-row gap-2">
        <Tile label="Buts marqués" value={data.goalsFor ?? 0} />
        <Tile label="Encaissés" value={data.goalsAgainst ?? 0} />
        <Tile label="Différence" value={goalDifference(data.goalsFor, data.goalsAgainst)} />
      </View>

      <View className="gap-2">
        <Label>Forme</Label>
        <FormStrip form={(data.form ?? []) as MatchResult[]} />
      </View>

      <Leaders title="Meilleurs buteurs" icon="ball" unit="but" leaders={data.topScorers ?? []} />
      <Leaders title="Hommes du match" icon="star" unit="fois" leaders={data.menOfTheMatch ?? []} />

      <RecentMatches matches={data.recent ?? []} />
      <TeamRatingSummaryLine teamId={teamId} />
    </Panel>
  );
}

function Label({ children }: { children: string }) {
  return (
    <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
      {children}
    </Text>
  );
}

// Full class names, so Tailwind finds them in the source.
const TILE_TONE = { success: 'text-success', danger: 'text-danger', neutral: 'text-ink' } as const;

/** A figure of the record, in the tiles' style of the card. */
function Tile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: number | string;
  tone?: keyof typeof TILE_TONE;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${label} : ${value}`}
      className="min-w-0 flex-1 items-center gap-0.5 rounded-xl border-2 border-line bg-canvas px-2 py-3"
    >
      <Text className={`font-display-bold text-3xl ${TILE_TONE[tone]}`}>{value}</Text>
      <Text numberOfLines={1} className="font-body text-[11px] uppercase text-ink-muted">
        {label}
      </Text>
    </View>
  );
}

type Leader = NonNullable<TeamStats['topScorers']>[number];

/** The podium of the team: a face, a name and a count, most first. */
function Leaders({
  title,
  icon,
  unit,
  leaders,
}: {
  title: string;
  icon: IconName;
  unit: 'but' | 'fois';
  leaders: readonly Leader[];
}) {
  const { colors } = useTheme();
  if (leaders.length === 0) return null;
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-1.5">
        <Icon name={icon} size={14} color={colors['ink-muted']} />
        <Label>{title}</Label>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {leaders.map((leader, index) => {
          const count = leader.count ?? 0;
          return (
            <View
              key={leader.playerId}
              className={`flex-row items-center gap-2 rounded-full py-1 pl-1 pr-3 ${index === 0 ? 'bg-highlight' : 'bg-raised'}`}
            >
              <Avatar
                name={leader.displayName ?? '?'}
                photoUri={apiUrl(leader.photoUrl)}
                size={28}
                ring={index === 0 ? 'on-highlight' : 'surface'}
              />
              <Text
                className={`font-body-semibold text-sm ${index === 0 ? 'text-on-highlight' : 'text-ink'}`}
              >
                {leader.displayName}
              </Text>
              <Text
                className={`font-display-bold text-sm ${index === 0 ? 'text-on-highlight' : 'text-ink-muted'}`}
              >
                {unit === 'but' ? `${count} but${count > 1 ? 's' : ''}` : `${count}×`}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// Full class names, so Tailwind finds them in the source.
const RESULT_TONE: Record<MatchResult, string> = {
  WIN: 'bg-success-soft text-success',
  DRAW: 'bg-raised text-ink-muted',
  LOSS: 'bg-danger-soft text-danger',
};

/** The latest matches, latest first; each opens its page. */
function RecentMatches({ matches }: { matches: NonNullable<TeamStats['recent']> }) {
  if (matches.length === 0) return null;
  return (
    <View className="gap-2">
      <Label>Derniers matchs</Label>
      {matches.map((match) => {
        const result = (match.result ?? 'DRAW') as MatchResult;
        const opponent = match.opponentName?.trim() || 'l’adversaire';
        return (
          <Pressable
            key={match.matchId}
            accessibilityRole="link"
            accessibilityLabel={`${resultWord(result)} contre ${opponent}, ${match.goalsFor} à ${match.goalsAgainst}, ${matchDay(match.playedAt)}`}
            onPress={(event) => {
              zoomFrom(event);
              router.push({ pathname: '/match', params: { id: match.matchId ?? '' } });
            }}
            className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5"
          >
            <View className={`rounded-md px-2 py-1 ${RESULT_TONE[result]}`}>
              <Text className={`font-body-bold text-[11px] uppercase ${RESULT_TONE[result]}`}>
                {resultWord(result)}
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                contre {opponent}
              </Text>
              <Text className="font-body text-xs text-ink-muted">{matchDay(match.playedAt)}</Text>
            </View>
            <Text className="font-display-bold text-xl text-ink">
              {match.goalsFor} – {match.goalsAgainst}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
