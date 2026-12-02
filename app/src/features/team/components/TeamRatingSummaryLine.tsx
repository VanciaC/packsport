import { Text, View } from 'react-native';

import { useTeamRatingSummary } from '../api/useTeamRatings';
import { criterionName, formatTeamScore } from '../model/teamRating';

/**
 * A team's collective ratings on "Mes équipes" (US-55): per criterion, the mean of the medians of
 * its matches (RG-10), shown from three voters (RG-09). Nothing before the first rating.
 */
export function TeamRatingSummaryLine({ teamId }: { teamId: string }) {
  const summary = useTeamRatingSummary(teamId).data;
  if (!summary || (summary.scores ?? []).length === 0) return null;
  const matches = summary.matchCount ?? 0;
  return (
    <View className="gap-1.5">
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        Note d’équipe · {matches} match{matches > 1 ? 's' : ''}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {(summary.scores ?? []).map((score) => (
          <View key={score.code} className="rounded-lg bg-canvas px-3 py-1.5">
            <Text className="font-body text-xs text-ink-muted">
              {criterionName(score.code)}{' '}
              <Text className="font-body-bold text-sm text-ink">
                {formatTeamScore(score.value)}
              </Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
