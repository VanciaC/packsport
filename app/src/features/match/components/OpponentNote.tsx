import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon } from '@/shared/ui';

import { matchWhen } from '../model/matchDisplay';

/**
 * #270, under the scoreboard: while the opponent team picked by its code has not answered, who
 * the match waits for and until when; once a match with a team has no confirmed opponent, that
 * it is "non vérifié": it counts for the players' cards, not in the teams' records. Nothing for
 * a match between sides composed by hand, nor for a verified one.
 */
export function OpponentNote({
  match,
}: {
  match: {
    verified?: boolean;
    opponentAnswerBy?: string | null;
    sideA?: { teamId?: string | null };
    sideB?: { name?: string | null; teamId?: string | null };
  };
}) {
  const { colors } = useTheme();
  const waiting = Boolean(match.opponentAnswerBy);
  const unverified = !match.verified && Boolean(match.sideA?.teamId);
  if (!waiting && !unverified) return null;
  return (
    <View className="flex-row gap-2.5 rounded-xl border border-dashed border-line px-3 py-2.5">
      <Icon name={waiting ? 'clock' : 'shield'} size={18} color={colors.brand} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-body-bold text-sm text-ink">
          {waiting ? `En attente de ${match.sideB?.name ?? 'l’adversaire'}` : 'Non vérifié'}
        </Text>
        <Text className="font-body text-xs leading-4 text-ink-muted">
          {waiting
            ? `Son capitaine ou un responsable coche qui a joué, avant ${matchWhen(match.opponentAnswerBy)}. La validation attend sa réponse ; sans réponse, ce côté est rempli d’invités.`
            : 'L’adversaire n’est pas une équipe de l’app qui a confirmé : le match compte pour vos cartes, pas dans le bilan de ton équipe.'}
        </Text>
      </View>
    </View>
  );
}
