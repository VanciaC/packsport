import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  BackButton,
  Button,
  Columns,
  ConfirmButton,
  Notice,
  Panel,
  ScoreBoxes,
  Screen,
  Stepper,
  Title,
  Toast,
} from '@/shared/ui';

import {
  useDeleteMatch,
  useMatch,
  useRecordScore,
  useRecordStats,
  useValidateMatch,
} from '../api/useMatchSheet';
import { useMyMatches, type MyMatch } from '../api/useMyMatches';
import { ValidationNote } from '../components/ValidationNote';
import { matchStatus, matchWhen, sideLabel } from '../model/matchDisplay';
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

  const validate = useValidateMatch(match.id!);
  const remove = useDeleteMatch(match.id!);
  const status = matchStatus({
    validatedAt: stored.validatedAt,
    validatesAt: stored.validatesAt,
    score: stored.score?.periods,
  });
  const locked = status.tone === 'done';
  // The score and the stats can be entered by a manager, until the match is validated.
  const editing = manages.size > 0 && !locked;
  const scoreChanged = savedScore?.a !== score.a || savedScore?.b !== score.b;

  const doValidate = async () => {
    const error = await validate
      .mutateAsync()
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) show('Match validé');
  };
  const doDelete = async () => {
    const error = await remove.mutateAsync().catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) router.replace('/matches');
  };

  const statusStyle = {
    // Outlined and grey (#45): not to be read as a result, like "Victoire".
    done: 'border-line bg-transparent text-ink-muted',
    pending: 'border-brand bg-raised text-brand',
    todo: 'border-line bg-raised text-ink-muted',
  }[status.tone];

  // The scoreboard (#35): the teams on each side, the score huge in the middle, like the
  // board of a stadium; the counters sit in it while the score can still be entered.
  const sideHead = (side: Side) => {
    const view = side === 'A' ? match.sideA : match.sideB;
    const players = view?.players ?? [];
    return (
      <View className={`min-w-0 flex-1 gap-2 ${side === 'A' ? 'items-start' : 'items-end'}`}>
        <Text
          numberOfLines={1}
          className={`font-display text-2xl uppercase ${match.mySide === side ? 'text-brand' : 'text-ink'}`}
        >
          {sideLabel(view?.name, side)}
        </Text>
        <Text className="font-body text-xs text-ink-muted">
          {players.length} joueur{players.length > 1 ? 's' : ''}
          {match.mySide === side ? ' · ton équipe' : ''}
        </Text>
      </View>
    );
  };

  const board = (
    <View className="gap-4 overflow-hidden rounded-[28px] border-2 border-brand bg-surface p-5">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="font-body-semibold text-sm text-ink-muted">
          {matchWhen(match.playedAt)}
          {match.location ? ` · ${match.location}` : ''} · {match.playersPerSide} c.{' '}
          {match.playersPerSide}
        </Text>
        <Text
          className={`rounded-md border px-2.5 py-1 font-display-bold text-sm uppercase ${statusStyle}`}
        >
          {status.label}
        </Text>
      </View>
      <View className="flex-row items-center gap-4">
        {sideHead('A')}
        <View className="items-center gap-2">
          {editing ? (
            <View className="flex-row items-center gap-3">
              <Stepper
                label="Buts de l’équipe A"
                value={score.a}
                onChange={(value) => setScore({ ...score, a: value })}
                size="lg"
              />
              <Text className="font-display text-4xl text-ink-muted">–</Text>
              <Stepper
                label="Buts de l’équipe B"
                value={score.b}
                onChange={(value) => setScore({ ...score, b: value })}
                size="lg"
              />
            </View>
          ) : savedScore ? (
            // The winning score in green, the losing one in red, like everywhere else (#45).
            <ScoreBoxes periods={[{ left: savedScore.a, right: savedScore.b }]} size="xl" />
          ) : (
            <Text className="font-display text-7xl leading-[80px] text-ink-muted">– –</Text>
          )}
          <Text className="font-body-bold text-[11px] uppercase tracking-widest text-ink-muted">
            Score final
          </Text>
        </View>
        {sideHead('B')}
      </View>
      {editing ? (
        <View className="flex-row flex-wrap items-center justify-center gap-3">
          <Text className="font-body text-xs text-ink-muted">
            {savedScore
              ? 'Tu t’es trompé ? Change les chiffres (− / + ou tape-les), puis corrige.'
              : 'Avec − / +, ou tape directement les chiffres.'}
          </Text>
          <Button
            label={savedScore ? 'Corriger le score' : 'Enregistrer le score'}
            size="sm"
            onPress={saveScore}
            loading={recordScore.isPending}
            disabled={scoreProblem(score) !== null || !scoreChanged}
          />
        </View>
      ) : null}
      {recordScore.data ? <Notice tone="error" message={recordScore.data} /> : null}
    </View>
  );

  const statsOf = (side: Side) => {
    const view = side === 'A' ? match.sideA : match.sideB;
    const managed = manages.has(side) && !locked;
    const problem = managed ? statsProblem(lines, side, savedScore) : null;
    const changes = changedStats(lines, savedStats, side);
    const scored = savedScore ? (side === 'A' ? savedScore.a : savedScore.b) : null;
    return (
      <Panel
        key={side}
        dense
        title={sideLabel(view?.name, side)}
        hint={
          scored === null
            ? 'Stats après le score.'
            : `${sideGoals(lines, side)} / ${scored} buts répartis`
        }
      >
        <View className="gap-1.5">
          {(view?.players ?? []).map((player) => {
            const line = lines.find((candidate) => candidate.playerId === player.id);
            return (
              <View
                key={player.id}
                className="flex-row items-center gap-2 rounded-lg border border-line bg-canvas px-2 py-1"
              >
                <Avatar
                  name={player.displayName ?? '?'}
                  photoUri={apiUrl(player.photoUrl)}
                  size={28}
                />
                <Text
                  numberOfLines={1}
                  className="min-w-0 flex-1 font-body-semibold text-sm text-ink"
                >
                  {player.displayName}
                  {player.guest ? <Text className="text-ink-muted"> · invité</Text> : null}
                </Text>
                {statCodes.map(({ code, name }) => (
                  <View key={code} className="items-center">
                    <Text className="font-body-bold text-[9px] uppercase tracking-widest text-ink-muted">
                      {statLabel(code, name)}
                    </Text>
                    {managed && savedScore ? (
                      <Stepper
                        label={`${statLabel(code, name)} de ${player.displayName}`}
                        value={line?.stats[code] ?? null}
                        onChange={(value) => setStat(player.id ?? '', code, value)}
                        max={code === GOALS ? (scored ?? 0) : 99}
                        size="sm"
                      />
                    ) : (
                      <Text className="font-display text-xl text-ink">
                        {savedStats[player.id ?? '']?.[code] ?? '–'}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            );
          })}
        </View>
        {managed && savedScore ? (
          <View className="gap-2">
            <Text className="font-body text-xs text-ink-muted">
              {problem ??
                'Remplis seulement les joueurs dont tu connais les stats ; complète ou corrige jusqu’à la validation.'}
            </Text>
            {recordStats.data ? <Notice tone="error" message={recordStats.data} /> : null}
            <Button
              label="Enregistrer les stats"
              size="sm"
              onPress={() => saveStats(side)}
              loading={recordStats.isPending}
              disabled={problem !== null || changes.length === 0}
            />
          </View>
        ) : null}
      </Panel>
    );
  };

  // The creator's decisions, apart and confirmed: validating locks the result, deleting
  // removes the match with its stats and the ratings given on it.
  const creatorActions = match.createdByMe ? (
    <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
      {!locked ? (
        <View className="gap-2">
          <Text className="font-body text-sm text-ink">
            Valider fige le score et les stats tout de suite, sans attendre la validation
            automatique (72 h après la création).
          </Text>
          <ConfirmButton
            label="Valider le match"
            question="Valider définitivement le score et les stats ?"
            confirmLabel="Valider"
            icon="check"
            size="sm"
            loading={validate.isPending}
            disabled={!savedScore}
            onConfirm={doValidate}
          />
          {validate.data ? <Notice tone="error" message={validate.data} /> : null}
        </View>
      ) : null}
      <ConfirmButton
        label="Supprimer le match"
        question="Supprimer le match, ses stats et les notes données ? Les badges et succès qu’il débloquait disparaissent aussi."
        confirmLabel="Supprimer"
        variant="danger"
        size="sm"
        loading={remove.isPending}
        onConfirm={doDelete}
      />
      {remove.data ? <Notice tone="error" message={remove.data} /> : null}
    </View>
  ) : null;

  return (
    <Screen insideTabs>
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <View className="flex-row items-center gap-3">
          <BackButton label="Retour à mes matchs" onPress={backToMatches} />
          <Title subtitle="Résultat du match">Le match</Title>
        </View>
        <Button
          label="Mes matchs"
          variant="secondary"
          size="sm"
          onPress={() => router.replace('/matches')}
        />
      </View>
      {toast}
      {board}
      {/* Under the board, where the score and the stats are entered (#45). */}
      <ValidationNote stage={locked ? 'validated' : 'open'} validatesAt={stored.validatesAt} />
      <Columns>
        <>{statsOf('A')}</>
        <>
          {statsOf('B')}
          {creatorActions}
        </>
      </Columns>
    </Screen>
  );
}

/**
 * Back to "Mes matchs" (#45). Not router.back(): the pages are sibling tabs, and going back
 * from a tab lands on the first one, the home page.
 */
function backToMatches() {
  router.navigate('/matches');
}
