import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Notice, Panel } from '@/shared/ui';

import { useAnswerDeclaration, useDeclareStats } from '../api/useMatchSheet';
import { declarationText } from '../model/declarations';
import { GOALS, statLabel, statMax, statShortLabel, type StatLine } from '../model/matchSheet';
import { StatCounter } from './StatEntry';

type StatCode = { code: string; name?: string };
type Stats = Record<string, number>;

/**
 * #350, for a player of the match who does not manage their side: they declare their own goals
 * and assists, within what their side scored; the manager of the side accepts or corrects them.
 * Says what waits, or what counts.
 */
export function MyStatsDeclaration({
  matchId,
  statCodes,
  scored,
  accepted,
  declared,
}: {
  matchId: string;
  statCodes: readonly StatCode[];
  /** The goals of the player's side: no player has more goals, nor goals plus assists. */
  scored: number;
  /** The stats that count, entered or accepted by the manager; undefined for none. */
  accepted?: Stats;
  /** What the player declared and waits for an answer; undefined for nothing. */
  declared?: Stats;
}) {
  const declare = useDeclareStats(matchId);
  const [stats, setStats] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(
      statCodes.map(({ code }) => [code, declared?.[code] ?? accepted?.[code] ?? null]),
    ),
  );
  // One line alone: the limits of one player, the side's totals are checked on acceptance.
  const line: StatLine[] = [{ playerId: 'me', side: 'A', stats }];
  const filled = Object.fromEntries(
    Object.entries(stats).flatMap(([code, value]) => (value === null ? [] : [[code, value]])),
  ) as Stats;
  const unchanged = JSON.stringify(filled) === JSON.stringify(declared ?? accepted ?? {});
  const status = declared
    ? `Envoyé : ${declarationText(declared)}. En attente de la réponse de ton équipe.`
    : accepted
      ? `Tes stats comptent : ${declarationText(accepted)}.`
      : 'Tes buts et passes décisives, que ton équipe valide ensuite.';

  return (
    <Panel dense title="Mes stats" hint={status}>
      <View className="flex-row gap-2">
        {statCodes.map(({ code, name }) => (
          <StatCounter
            key={code}
            code={code}
            label={statShortLabel(code, name)}
            player="moi"
            value={stats[code] ?? null}
            onChange={(value) => setStats((current) => ({ ...current, [code]: value }))}
            max={statMax(code, line, 'me', scored)}
          />
        ))}
      </View>
      {declare.data ? <Notice tone="error" message={declare.data} /> : null}
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Text className="min-w-[160px] flex-1 font-body text-xs text-ink-muted">
          {stats[GOALS] === null
            ? `Indique tes ${statLabel(GOALS).toLowerCase()}, même zéro.`
            : 'Seules les stats validées par ton équipe comptent.'}
        </Text>
        <Button
          label={declared ? 'Modifier ma déclaration' : 'Déclarer mes stats'}
          size="sm"
          loading={declare.isPending}
          disabled={stats[GOALS] === null || unchanged}
          onPress={() => void declare.mutateAsync(filled).catch(() => null)}
        />
      </View>
    </Panel>
  );
}

/**
 * #350, in the panel of a side the player manages: what its players declared, each to accept
 * ("Accepter": it counts) or turn down; correcting is entering the right stats above.
 */
export function DeclarationsToAnswer({
  matchId,
  declarations,
  nameOf,
}: {
  matchId: string;
  declarations: readonly { playerId: string; stats: Stats }[];
  nameOf: (playerId: string) => string;
}) {
  const answer = useAnswerDeclaration(matchId);
  const [answering, setAnswering] = useState<string | null>(null);
  if (declarations.length === 0) return null;
  const send = (playerId: string, accept: boolean) => {
    setAnswering(playerId);
    void answer.mutateAsync({ playerId, accept }).catch(() => null);
  };
  return (
    <View className="gap-2 rounded-xl border border-dashed border-brand p-3">
      <Text className="font-body-bold text-sm text-ink">Stats déclarées à valider</Text>
      <Text className="font-body text-xs leading-4 text-ink-muted">
        Accepte-les, ou corrige les compteurs ci-dessus puis enregistre.
      </Text>
      {answer.data ? <Notice tone="error" message={answer.data} /> : null}
      {declarations.map(({ playerId, stats }) => (
        <View key={playerId} className="flex-row flex-wrap items-center gap-2">
          <Text className="min-w-[140px] flex-1 font-body text-sm text-ink">
            <Text className="font-body-semibold">{nameOf(playerId)}</Text>
            {` · ${declarationText(stats)}`}
          </Text>
          <View className="flex-row gap-2">
            <Button
              label="Accepter"
              icon="check"
              size="sm"
              accessibilityLabel={`Accepter les stats de ${nameOf(playerId)}`}
              loading={answer.isPending && answering === playerId}
              onPress={() => send(playerId, true)}
            />
            <Button
              label="Refuser"
              variant="secondary"
              size="sm"
              accessibilityLabel={`Refuser les stats de ${nameOf(playerId)}`}
              onPress={() => send(playerId, false)}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
