import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Button, Columns, Notice, Panel, Screen, Stepper, Title, Toast } from '@/shared/ui';

import { useMatch, useRecordScore, useRecordStats } from '../api/useMatchSheet';
import { useMyMatches, type MyMatch } from '../api/useMyMatches';
import { matchWhen, sideLabel } from '../model/matchDisplay';
import {
  changedStats,
  GOALS,
  scoreProblem,
  sideGoals,
  statLabel,
  statsProblem,
  type ScoreDraft,
  type Side,
  type StatLine,
} from '../model/matchSheet';

/**
 * The page of a played match (#156), from "Mes matchs": both sides and the score, then each
 * player's stats. The manager of a side (its referent, or the creator) enters the score (US-15)
 * and the goals and assists of the side's players (US-17); everyone else reads them.
 */
export function MatchScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const mine = useMyMatches();
  const sheet = useMatch(id);
  const match = (mine.data ?? []).find((candidate) => candidate.id === id);
  // Here rather than in the sheet: the sheet starts again after a save, the toast must stay.
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const notify = (text: string) => setToast((current) => ({ id: (current?.id ?? 0) + 1, text }));

  if (mine.isPending || sheet.isPending) {
    return (
      <Screen insideTabs>
        <Title>Le match</Title>
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du match" />
      </Screen>
    );
  }
  if (!match || !sheet.data) {
    return (
      <Screen insideTabs>
        <Title>Le match</Title>
        <Notice tone="error" message="Ce match n’a pas pu être chargé." />
        <Button label="Mes matchs" variant="secondary" onPress={() => router.replace('/matches')} />
      </Screen>
    );
  }
  // Keyed by what the API stored: after a save, the sheet starts again from the saved values.
  const key = `${JSON.stringify(sheet.data.score?.periods)}|${JSON.stringify(sheet.data.playerStats)}`;
  return (
    <Sheet
      key={key}
      match={match}
      stored={sheet.data}
      onSaved={notify}
      toast={
        toast ? <Toast message={toast.text} id={toast.id} onHide={() => setToast(null)} /> : null
      }
    />
  );
}

type Stored = NonNullable<ReturnType<typeof useMatch>['data']>;

function Sheet({
  match,
  stored,
  onSaved,
  toast,
}: {
  match: MyMatch;
  stored: Stored;
  onSaved: (text: string) => void;
  toast: ReactNode;
}) {
  const sport = useSport(DEFAULT_SPORT);
  const recordScore = useRecordScore(match.id!);
  const recordStats = useRecordStats(match.id!);
  const manages = new Set(match.canManage ?? []);
  const statCodes = (sport.data?.stats ?? []).flatMap((stat) =>
    stat.code ? [{ code: stat.code, name: stat.name }] : [],
  );

  const period = stored.score?.periods?.[0];
  const savedScore = period ? { a: period.sideA ?? 0, b: period.sideB ?? 0 } : null;
  const [score, setScore] = useState<ScoreDraft>({
    a: savedScore?.a ?? null,
    b: savedScore?.b ?? null,
  });

  const savedStats: Record<string, Record<string, number>> = Object.fromEntries(
    (stored.playerStats ?? []).map((line) => [line.playerId ?? '', line.stats ?? {}]),
  );
  const [lines, setLines] = useState<StatLine[]>(() =>
    (['A', 'B'] as const).flatMap((side) =>
      ((side === 'A' ? match.sideA : match.sideB)?.players ?? []).map((player) => ({
        playerId: player.id ?? '',
        side,
        stats: Object.fromEntries(
          statCodes.map(({ code }) => [code, savedStats[player.id ?? '']?.[code] ?? null]),
        ),
      })),
    ),
  );
  const setStat = (playerId: string, code: string, value: number) =>
    setLines((current) =>
      current.map((line) =>
        line.playerId === playerId ? { ...line, stats: { ...line.stats, [code]: value } } : line,
      ),
    );

  const show = onSaved;
  const saveScore = async () => {
    if (score.a === null || score.b === null) return;
    const error = await recordScore
      .mutateAsync({ a: score.a, b: score.b })
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) show('Score enregistré');
  };
  const saveStats = async (side: Side) => {
    const error = await recordStats
      .mutateAsync(changedStats(lines, savedStats, side))
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) show('Stats enregistrées');
  };

  const scoreBoard = (
    <Panel title="Score final">
      <View className="flex-row items-center justify-center gap-4">
        {(['A', 'B'] as const).map((side) => (
          <View key={side} className="flex-1 items-center gap-2">
            <Text
              numberOfLines={1}
              className={`font-display-bold text-lg uppercase ${match.mySide === side ? 'text-brand' : 'text-ink'}`}
            >
              {sideLabel((side === 'A' ? match.sideA : match.sideB)?.name, side)}
              {match.mySide === side ? ' · toi' : ''}
            </Text>
            {manages.size > 0 ? (
              <Stepper
                label={`Buts de l’${sideLabel(null, side).toLowerCase()}`}
                value={side === 'A' ? score.a : score.b}
                onChange={(value) => setScore({ ...score, [side === 'A' ? 'a' : 'b']: value })}
                size="lg"
              />
            ) : (
              <Text className="font-display text-6xl text-ink">
                {savedScore ? (side === 'A' ? savedScore.a : savedScore.b) : '–'}
              </Text>
            )}
          </View>
        ))}
      </View>
      {manages.size > 0 ? (
        <View className="gap-2">
          <Text className="font-body text-xs text-ink-muted">
            {savedScore
              ? 'Tu t’es trompé ? Change les chiffres (− / + ou tape-les), puis corrige le score.'
              : 'Avec − / +, ou tape directement les chiffres.'}
          </Text>
          {recordScore.data ? <Notice tone="error" message={recordScore.data} /> : null}
          <Button
            label={savedScore ? 'Corriger le score' : 'Enregistrer le score'}
            onPress={saveScore}
            loading={recordScore.isPending}
            disabled={
              scoreProblem(score) !== null ||
              (savedScore?.a === score.a && savedScore?.b === score.b)
            }
          />
        </View>
      ) : !savedScore ? (
        <Text className="font-body text-sm text-ink-muted">
          En attente du score : le référent de chaque équipe, ou le créateur du match, le saisit.
        </Text>
      ) : null}
    </Panel>
  );

  const statsOf = (side: Side) => {
    const view = side === 'A' ? match.sideA : match.sideB;
    const managed = manages.has(side);
    const problem = managed ? statsProblem(lines, side, savedScore) : null;
    const changes = changedStats(lines, savedStats, side);
    const scored = savedScore ? (side === 'A' ? savedScore.a : savedScore.b) : null;
    return (
      <Panel
        key={side}
        title={`Stats · ${sideLabel(view?.name, side)}`}
        hint={
          scored === null
            ? 'Après le score.'
            : `${sideGoals(lines, side)} / ${scored} buts répartis`
        }
      >
        {(view?.players ?? []).map((player) => {
          const line = lines.find((candidate) => candidate.playerId === player.id);
          return (
            <View
              key={player.id}
              className="flex-row flex-wrap items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2"
            >
              <Avatar
                name={player.displayName ?? '?'}
                photoUri={apiUrl(player.photoUrl)}
                size={36}
              />
              <Text
                numberOfLines={1}
                className="min-w-[90px] flex-1 font-body-semibold text-sm text-ink"
              >
                {player.displayName}
                {player.guest ? <Text className="text-ink-muted"> · invité</Text> : null}
              </Text>
              {statCodes.map(({ code, name }) => (
                <View key={code} className="items-center">
                  <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
                    {statLabel(code, name)}
                  </Text>
                  {managed && savedScore ? (
                    <Stepper
                      label={`${statLabel(code, name)} de ${player.displayName}`}
                      value={line?.stats[code] ?? null}
                      onChange={(value) => setStat(player.id ?? '', code, value)}
                      max={code === GOALS ? (scored ?? 0) : 99}
                    />
                  ) : (
                    <Text className="font-display text-2xl text-ink">
                      {savedStats[player.id ?? '']?.[code] ?? '–'}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          );
        })}
        {managed && savedScore ? (
          <View className="gap-2">
            <Text className="font-body text-xs text-ink-muted">
              Remplis seulement les joueurs dont tu connais les stats ; tu pourras compléter ou
              corriger plus tard.
            </Text>
            {problem ? (
              <Text className="font-body-semibold text-sm text-ink-muted">{problem}</Text>
            ) : null}
            {recordStats.data ? <Notice tone="error" message={recordStats.data} /> : null}
            <Button
              label="Enregistrer les stats"
              onPress={() => saveStats(side)}
              loading={recordStats.isPending}
              disabled={problem !== null || changes.length === 0}
            />
          </View>
        ) : null}
      </Panel>
    );
  };

  return (
    <Screen insideTabs>
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Title
          subtitle={`${matchWhen(match.playedAt)}${match.location ? ` · ${match.location}` : ''}`}
        >
          Le match
        </Title>
        <Button
          label="Mes matchs"
          variant="secondary"
          size="sm"
          onPress={() => router.replace('/matches')}
        />
      </View>
      {toast}
      <Columns>
        <>{scoreBoard}</>
        <>
          {statsOf('A')}
          {statsOf('B')}
        </>
      </Columns>
    </Screen>
  );
}
