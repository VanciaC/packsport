import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { useSport } from '@/features/sport';
import { TeamRatingPanel } from '@/features/team';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { agreeAll } from '@/shared/grammar';
import { anchors } from '@/shared/links';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  BackButton,
  Button,
  Columns,
  FinalBadge,
  focusParams,
  ConfirmButton,
  CountdownBadge,
  Notice,
  PageHeader,
  PlayerLink,
  Panel,
  Scoreboard,
  ScoreBoxes,
  Screen,
  ScrollAnchor,
  Stepper,
  Title,
  Toast,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';

import {
  useAskStats,
  useDeleteMatch,
  useMatch,
  useRecordScore,
  useRecordStats,
  useSeeAddition,
  useValidateMatch,
  useWithdrawFromMatch,
} from '../api/useMatchSheet';
import { useMyMatches, type MyMatch } from '../api/useMyMatches';
import { GuestClaimsPanel } from '../components/GuestClaimsPanel';
import { LineupPanel } from '../components/LineupPanel';
import { MatchInvitePanel } from '../components/MatchInvitePanel';
import { OpponentNote } from '../components/OpponentNote';
import { ScoreContestNote } from '../components/ScoreContestNote';
import { DeclaredAnswer, MyStatsAnswer } from '../components/StatDeclarations';
import { PlayerActions, StatBudget, StatCounter } from '../components/StatEntry';
import { ValidationNote } from '../components/ValidationNote';
import { matchStatus, matchWhen, outcome, sideLabel } from '../model/matchDisplay';
import { isUpcoming } from '../model/matchTabs';
import {
  changedStats,
  isFilled,
  scoreProblem,
  sideGoals,
  statBudget,
  statLabel,
  statMax,
  statShortLabel,
  statsProblem,
  type ScoreDraft,
  type Side,
  type StatLine,
} from '../model/matchSheet';
import { canAsk, declarationFit, rowState, rowStatus } from '../model/playerSheet';

/**
 * The page of a played match (#156), from "Mes matchs": both sides and the score, then each
 * player's stats. The manager of a side (its referent, or the creator) enters the score (US-15)
 * and the goals and assists of the side's players (US-17); everyone else reads them. #373: the
 * sheet is filled player by player with what is known, the players are asked for their own, and
 * it stays open during the rating window.
 * `cardsOf` adds each side's cards on top of its stats (#331).
 */
export function MatchScreen({ cardsOf }: { cardsOf?: CardsOf } = {}) {
  const { colors } = useTheme();
  // `from=match-card`: opened from a match card of the history (#37). The arrow goes back to the
  // page before (#224); this only says where to go when there is none.
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const back: Href =
    from === 'match-card' ? { pathname: '/match-card', params: { matchId: id } } : '/matches';
  const mine = useMyMatches();
  const sheet = useMatch(id);
  const match = (mine.data ?? []).find((candidate) => candidate.id === id);
  // Opened: being put in this match is no longer news on the home page.
  const { mutate: seeAddition } = useSeeAddition(id);
  const addedToSee = match?.addedToSee === true;
  useEffect(() => {
    if (addedToSee) seeAddition();
  }, [addedToSee, seeAddition]);
  // Here rather than in the sheet: the sheet starts again after a save, the toast must stay.
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const notify = (text: string) => setToast((current) => ({ id: (current?.id ?? 0) + 1, text }));

  if (mine.isPending || sheet.isPending) {
    return (
      <Screen insideTabs>
        <Title>Feuille de match</Title>
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du match" />
      </Screen>
    );
  }
  if (!match || !sheet.data) {
    return (
      <Screen insideTabs>
        <Title>Feuille de match</Title>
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
      back={back}
      cardsOf={cardsOf}
      toast={
        toast ? <Toast message={toast.text} id={toast.id} onHide={() => setToast(null)} /> : null
      }
    />
  );
}

type Players = NonNullable<NonNullable<MyMatch['sideA']>['players']>;

/** Draws the cards of a side's players (#331), given by the feature that knows them. */
type CardsOf = (players: Players, everyone: Players, team: string) => ReactNode;

type Stored = NonNullable<ReturnType<typeof useMatch>['data']>;

function Sheet({
  match,
  stored,
  onSaved,
  back,
  cardsOf,
  toast,
}: {
  match: MyMatch;
  stored: Stored;
  onSaved: (text: string) => void;
  /** Where the arrow goes: "Mes matchs", or the page the match was opened from. */
  back: Href;
  cardsOf?: CardsOf;
  toast: ReactNode;
}) {
  const sport = useSport(DEFAULT_SPORT);
  const wide = useWideLayout();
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

  // #373: a null stat is "Je sais plus", which the generated types don't say.
  const savedStats: Record<string, Record<string, number | null>> = Object.fromEntries(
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
        filled: savedStats[player.id ?? ''] !== undefined,
      })),
    ),
  );
  // #350: the stats players declared, waiting for the manager of their side.
  const declarations = (stored.statDeclarations ?? []).map((declared) => ({
    playerId: declared.playerId ?? '',
    stats: (declared.stats ?? {}) as Record<string, number | null>,
  }));
  // #373: the players asked for their stats, and the answers being corrected here.
  const askedIds = new Set((stored.statRequests ?? []).map((request) => request.playerId ?? ''));
  const [correcting, setCorrecting] = useState<ReadonlySet<string>>(new Set());
  const everyone = [...(match.sideA?.players ?? []), ...(match.sideB?.players ?? [])];
  const nameOf = (playerId: string) =>
    everyone.find((player) => player.id === playerId)?.displayName ?? 'Un joueur';
  const setStat = (playerId: string, code: string, value: number) =>
    setLines((current) =>
      current.map((line) =>
        line.playerId === playerId
          ? { ...line, stats: { ...line.stats, [code]: value }, filled: true }
          : line,
      ),
    );
  // #373: "Je sais plus" for every stat of a player, which blocks nothing.
  const forget = (playerId: string) =>
    setLines((current) =>
      current.map((line) =>
        line.playerId === playerId
          ? {
              ...line,
              stats: Object.fromEntries(Object.keys(line.stats).map((code) => [code, null])),
              filled: true,
            }
          : line,
      ),
    );
  // #373, "Corriger": the counters take the answer, cut down to what is left, to save.
  const correct = (playerId: string, fitted: Record<string, number | null>) => {
    setCorrecting((current) => new Set([...current, playerId]));
    setLines((current) =>
      current.map((line) =>
        line.playerId === playerId
          ? { ...line, stats: { ...line.stats, ...fitted }, filled: true }
          : line,
      ),
    );
  };
  const ask = useAskStats(match.id!);

  const show = onSaved;
  const saveScore = async () => {
    if (score.a === null || score.b === null) return;
    const error = await recordScore
      .mutateAsync({ a: score.a, b: score.b })
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) show('Score enregistré');
  };
  // The side of the last stats save: its error shows on that panel only, not on both (#45).
  const [statsSide, setStatsSide] = useState<Side | null>(null);
  // #344: on a phone, one stat at a time, picked on the budget above the players.
  const [pickedStat, setPickedStat] = useState<string | null>(null);
  const phoneStat = statCodes.find(({ code }) => code === pickedStat) ?? statCodes[0];
  const saveStats = async (side: Side) => {
    setStatsSide(side);
    const error = await recordStats
      .mutateAsync(changedStats(lines, savedStats, side))
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) show('Stats enregistrées');
  };

  const myId = useMe().data?.playerId;
  const myDeclaration = declarations.find((declared) => declared.playerId === myId)?.stats;
  const myRequest = (stored.statRequests ?? []).find((request) => request.playerId === myId);

  const validate = useValidateMatch(match.id!);
  const remove = useDeleteMatch(match.id!);
  const withdraw = useWithdrawFromMatch(match.id!);
  const showError = useErrorToast();
  const status = matchStatus({
    validatedAt: stored.validatedAt,
    validatesAt: stored.validatesAt,
    score: stored.score?.periods,
    scoreContest: match.scoreContest,
    scoreAnswerBy: match.scoreAnswerBy,
  });
  const locked = status.tone === 'done';
  // #297: both teams disagree on the score: it and the stats wait for their agreement.
  const contested = status.tone === 'contested';
  // #373: the stats stay open after validation, until the end of the rating window.
  const statsOpen = stored.statsOpen === true && !contested;
  // The score can be entered by a manager, from kickoff until the match is validated; against a
  // confirmed team, the opponent contests it instead of correcting it (#297).
  const upcoming = isUpcoming(match);
  const editing = match.canEnterScore === true;
  const scoreChanged = savedScore?.a !== score.a || savedScore?.b !== score.b;

  const doValidate = async () => {
    const error = await validate
      .mutateAsync()
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) show('Match validé');
    else showError(error);
  };
  const doWithdraw = async () => {
    const error = await withdraw
      .mutateAsync()
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) router.replace('/matches');
    else showError(error);
  };
  const doDelete = async () => {
    const error = await remove.mutateAsync().catch(() => 'Pas de connexion au serveur. Réessaie.');
    if (error === null) router.replace('/matches');
    else showError(error);
  };

  // Where the match stands, top right of the board like the other pages (#45): the countdown
  // to the automatic validation as the same red badge as "Noter", "Score définitif" once
  // validated, "À venir" before kickoff, else "Score à saisir".
  const statusBadge =
    status.tone === 'pending' && stored.validatesAt ? (
      <CountdownBadge
        until={stored.validatesAt}
        prefix="Validation auto dans"
        closedLabel="Score définitif"
      />
    ) : status.tone === 'done' ? (
      <FinalBadge />
    ) : (
      <Text className="rounded-md bg-raised px-2 py-0.5 font-display-bold text-sm uppercase text-ink-muted">
        {upcoming ? 'À venir' : status.label}
      </Text>
    );

  // The shared scoreboard (#45), the same as on "Noter": the counters sit in it while the
  // score can still be entered.
  const boardSide = (side: Side) => {
    const view = side === 'A' ? match.sideA : match.sideB;
    const count = view?.players?.length ?? 0;
    return {
      name: sideLabel(view?.name, side),
      tag: match.mySide === side ? 'Ton équipe' : undefined,
      // #183: "5 joueuses" when they are all women.
      detail: `${count} ${agreeAll(
        (view?.players ?? []).map((player) => player.sex),
        count > 1 ? 'joueurs' : 'joueur',
        count > 1 ? 'joueuses' : 'joueuse',
      )}`,
      mine: match.mySide === side,
      // #175: the crest and colour of the team the side came from.
      crestUri: apiUrl(view?.crestUrl),
      color: view?.color,
    };
  };
  const result = outcome(
    savedScore ? [{ sideA: savedScore.a, sideB: savedScore.b }] : null,
    match.mySide,
  );

  // The player's side on the left, like on "Noter" and in "Mes matchs" (#45).
  const [leftKey, rightKey] = match.mySide === 'B' ? (['B', 'A'] as const) : (['A', 'B'] as const);
  const stepper = (key: Side) => (
    <Stepper
      label={`Buts de l’équipe ${key}`}
      value={key === 'A' ? score.a : score.b}
      onChange={(value) => setScore(key === 'A' ? { ...score, a: value } : { ...score, b: value })}
      size="lg"
    />
  );

  const board = (
    <Scoreboard
      meta={`${matchWhen(match.playedAt)}${match.location ? ` · ${match.location}` : ''} · ${match.playersPerSide} c. ${match.playersPerSide}`}
      badge={statusBadge}
      left={boardSide(leftKey)}
      right={boardSide(rightKey)}
      center={
        editing ? (
          <View className="items-center gap-2">
            <View className="flex-row items-center gap-2">
              {stepper(leftKey)}
              <Text className="font-display text-4xl text-ink-muted">–</Text>
              {stepper(rightKey)}
            </View>
            <Button
              label={savedScore ? 'Corriger le score' : 'Enregistrer le score'}
              size="sm"
              onPress={saveScore}
              loading={recordScore.isPending}
              disabled={scoreProblem(score) !== null || !scoreChanged}
            />
          </View>
        ) : savedScore ? (
          <ScoreBoxes
            periods={[
              leftKey === 'A'
                ? { left: savedScore.a, right: savedScore.b }
                : { left: savedScore.b, right: savedScore.a },
            ]}
            size={wide ? 'lg' : 'md'}
          />
        ) : (
          <Text className="font-display text-5xl text-ink-muted">{upcoming ? 'VS' : '– –'}</Text>
        )
      }
      result={
        result && !editing
          ? {
              label: result === 'Nul' ? 'Match nul' : result,
              tone: result === 'Victoire' ? 'win' : result === 'Défaite' ? 'loss' : 'draw',
            }
          : null
      }
      footer={recordScore.data ? <Notice tone="error" message={recordScore.data} /> : null}
      wideCenter={editing}
    />
  );

  // #393: the first declared stats to answer on the page, in its order, also answer a link
  // that does not know whose ("Des stats à valider" on the home page).
  const firstDeclared = [leftKey, rightKey]
    .filter((side) => manages.has(side) && statsOpen && savedScore !== null)
    .flatMap((side) => (side === 'A' ? match.sideA : match.sideB)?.players ?? [])
    .map((player) => player.id ?? '')
    .find(
      (playerId) =>
        !correcting.has(playerId) &&
        declarations.some((declared) => declared.playerId === playerId),
    );
  const statsOf = (side: Side) => {
    const view = side === 'A' ? match.sideA : match.sideB;
    const managed = manages.has(side) && statsOpen;
    // Steppers to enter the stats, or the numbers once entered.
    const editable = managed && savedScore !== null;
    const problem = managed ? statsProblem(lines, side, savedScore) : null;
    const changes = changedStats(lines, savedStats, side);
    const scored = savedScore ? (side === 'A' ? savedScore.a : savedScore.b) : null;
    // #373: where each player stands, and who can still be asked for their stats.
    // What is typed counts before it is saved: a player filled here can no longer be asked.
    const stateOf = (playerId: string) => {
      const line = lines.find((candidate) => candidate.playerId === playerId);
      return rowState({
        saved: line && isFilled(line) ? line.stats : undefined,
        declared: correcting.has(playerId)
          ? undefined
          : declarations.find((declared) => declared.playerId === playerId)?.stats,
        asked: askedIds.has(playerId),
      });
    };
    const askable = (view?.players ?? []).filter((player) =>
      canAsk(
        stateOf(player.id ?? ''),
        { id: player.id ?? '', guest: player.guest === true, deleted: player.deleted },
        myId,
      ),
    );
    const askPlayers = (ids: string[]) => {
      setStatsSide(side);
      void ask
        .mutateAsync(ids)
        .then((error) => {
          if (error === null) show(ids.length > 1 ? 'Demandes envoyées' : 'Demande envoyée');
        })
        .catch(() => null);
    };
    return (
      // #393: "Saisis les stats de ton équipe" opens the page at the side's sheet.
      <ScrollAnchor key={side} id={anchors.stats(side)}>
        <Panel
          dense
          title={sideLabel(view?.name, side)}
          hint={
            scored === null
              ? 'Stats après le score.'
              : editable
                ? 'Mets les stats que tu connais. Tu ne sais pas ? Demande au joueur.'
                : `${sideGoals(lines, side)} / ${scored} buts répartis`
          }
        >
          {cardsOf?.(
            view?.players ?? [],
            [...(match.sideA?.players ?? []), ...(match.sideB?.players ?? [])],
            sideLabel(view?.name, side),
          )}
          <View className={editable ? 'gap-2' : 'gap-1'}>
            {/* #294: while entering, what is left to share out of the side's goals. */}
            {editable && scored !== null ? (
              <StatBudget
                budget={statBudget(lines, side, scored)}
                labelOf={(code) =>
                  statLabel(code, statCodes.find((stat) => stat.code === code)?.name)
                }
                selected={wide ? undefined : phoneStat?.code}
                onSelect={wide || statCodes.length < 2 ? undefined : setPickedStat}
              />
            ) : null}
            {/* #373: everyone at once, before the rows: no need to ask them one by one. */}
            {editable && askable.length > 1 ? (
              <Button
                label={`Demander aux ${askable.length} joueurs restants`}
                icon="send"
                variant="secondary"
                size="sm"
                fit
                loading={ask.isPending && statsSide === side}
                onPress={() => askPlayers(askable.map((player) => player.id ?? ''))}
              />
            ) : null}
            {/* The stats' names once, above the rows (#45), not repeated on each player. While
              entering, each counter carries its own name instead (#294). */}
            {editable ? null : (
              <View className="flex-row items-center gap-2 px-2">
                <View className="min-w-0 flex-1" />
                {statCodes.map(({ code, name }) => (
                  <View key={code} className={STAT_COLUMN}>
                    <Text className="font-body-bold text-[9px] uppercase tracking-widest text-ink-muted">
                      {statLabel(code, name)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            {(view?.players ?? []).map((player) => {
              const playerId = player.id ?? '';
              const line = lines.find((candidate) => candidate.playerId === playerId);
              const state = stateOf(playerId);
              const declared = declarations.find((candidate) => candidate.playerId === playerId);
              // #373: an answer to validate or correct takes the place of the counters.
              const answering = editable && state === 'declared' && declared !== undefined;
              const fit =
                answering && scored !== null
                  ? declarationFit(declared.stats, lines, playerId, side, scored)
                  : null;
              const status = editable
                ? rowStatus(state, {
                    name: player.displayName ?? '',
                    guest: player.guest === true && !player.deleted,
                    enteredByMe:
                      !savedStats[playerId] ||
                      stored.playerStats?.find((saved) => saved.playerId === playerId)
                        ?.enteredBy === myId,
                  })
                : null;
              const actions =
                editable && (state === 'empty' || state === 'asked') ? (
                  <PlayerActions
                    player={player.displayName ?? ''}
                    asked={state === 'asked'}
                    asking={ask.isPending}
                    onAsk={
                      askable.some((candidate) => candidate.id === playerId)
                        ? () => askPlayers([playerId])
                        : undefined
                    }
                    onForget={() => forget(playerId)}
                  />
                ) : null;
              const row = (
                <View
                  key={player.id}
                  className={`rounded-lg border bg-canvas ${
                    answering ? (fit?.over ? 'border-danger' : 'border-brand') : 'border-line'
                  } ${editable ? 'gap-2 p-2' : 'flex-row items-center gap-2 px-2 py-1'}`}
                >
                  <View
                    className={`flex-row items-center gap-2 ${editable ? '' : 'min-w-0 flex-1'}`}
                  >
                    <PlayerLink
                      playerId={player.guest ? null : player.id}
                      name={player.displayName ?? ''}
                      className="min-w-0 flex-1"
                    >
                      <View className="min-w-0 flex-1 flex-row items-center gap-2">
                        <Avatar
                          name={player.displayName ?? '?'}
                          photoUri={apiUrl(player.photoUrl)}
                          size={26}
                        />
                        {editable ? (
                          // #373: where the player stands under their name ("invité" included),
                          // which keeps the room it needs next to a phone's counter (#344).
                          <View className="min-w-0 flex-1">
                            <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                              {player.displayName}
                            </Text>
                            {status ? (
                              <Text
                                numberOfLines={wide ? 1 : 2}
                                className={`font-body text-xs ${
                                  state === 'declared' ? 'text-ink' : 'text-ink-muted'
                                }`}
                              >
                                {status}
                              </Text>
                            ) : null}
                          </View>
                        ) : (
                          <Text
                            numberOfLines={1}
                            className="min-w-0 flex-1 font-body-semibold text-sm text-ink"
                          >
                            {player.displayName}
                            {/* US-06: "Joueur supprimé" says it all, no "invité" after it. */}
                            {player.guest && !player.deleted ? (
                              <Text className="text-ink-muted"> · invité</Text>
                            ) : null}
                          </Text>
                        )}
                      </View>
                    </PlayerLink>
                    {wide ? actions : null}
                    {editable && !wide && !answering ? (
                      // #344: on a phone, the stat picked above, one counter a finger can press.
                      phoneStat ? (
                        <Stepper
                          label={`${statLabel(phoneStat.code, phoneStat.name)} de ${player.displayName ?? ''}`}
                          value={line?.stats[phoneStat.code] ?? null}
                          onChange={(value) => setStat(player.id ?? '', phoneStat.code, value)}
                          max={statMax(phoneStat.code, lines, player.id ?? '', scored ?? 0)}
                          size="touch"
                          quiet
                        />
                      ) : null
                    ) : null}
                  </View>
                  {answering && fit ? (
                    <DeclaredAnswer
                      matchId={match.id!}
                      playerId={playerId}
                      name={player.displayName ?? ''}
                      declared={declared.stats}
                      overText={fit.overText}
                      onCorrect={() => correct(playerId, fit.fitted)}
                    />
                  ) : editable && wide ? (
                    // #294: one labelled tile per stat, side by side under the name.
                    <View className="flex-row gap-2">
                      {statCodes.map(({ code, name }) => (
                        <StatCounter
                          key={code}
                          code={code}
                          label={statShortLabel(code, name)}
                          player={player.displayName ?? ''}
                          value={line?.stats[code] ?? null}
                          onChange={(value) => setStat(player.id ?? '', code, value)}
                          max={statMax(code, lines, player.id ?? '', scored ?? 0)}
                        />
                      ))}
                    </View>
                  ) : editable ? null : (
                    <View className="flex-row items-center gap-2">
                      {statCodes.map(({ code }) => (
                        <View key={code} className={STAT_COLUMN}>
                          <Text className="font-display text-xl text-ink">
                            {savedStats[player.id ?? '']?.[code] ?? '–'}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {/* On a phone under the name, which the counter already squeezes. */}
                  {!wide && actions ? <View className="pl-[34px]">{actions}</View> : null}
                </View>
              );
              if (!answering) return row;
              // #393: a push or a row about this answer opens the page at it.
              return (
                <ScrollAnchor
                  key={player.id}
                  id={
                    playerId === firstDeclared
                      ? [anchors.declaration(playerId), anchors.firstDeclaration]
                      : anchors.declaration(playerId)
                  }
                >
                  {row}
                </ScrollAnchor>
              );
            })}
          </View>
          {managed && savedScore ? (
            // What is wrong (or a short hint) and the button on one line.
            <View className="gap-2">
              {recordStats.data && statsSide === side ? (
                <Notice tone="error" message={recordStats.data} />
              ) : null}
              {ask.data && statsSide === side ? <Notice tone="error" message={ask.data} /> : null}
              <View className="flex-row flex-wrap items-center justify-between gap-3">
                <Text
                  className={`min-w-[160px] flex-1 font-body text-xs ${problem ? 'text-danger' : 'text-ink-muted'}`}
                >
                  {problem ?? 'Remplis ceux que tu connais : « – » veut dire inconnu, compté 0.'}
                </Text>
                <Button
                  label="Enregistrer les stats"
                  size="sm"
                  onPress={() => saveStats(side)}
                  loading={recordStats.isPending && statsSide === side}
                  disabled={problem !== null || changes.length === 0}
                />
              </View>
            </View>
          ) : null}
        </Panel>
      </ScrollAnchor>
    );
  };

  // The creator's decisions, in the header like "Changer de match" on "Noter" (#45): validating
  // locks the result, deleting removes the match with its stats and the ratings given on it.
  const creatorActions = match.createdByMe ? (
    <View className="flex-row flex-wrap items-center gap-2">
      {/* #349: not while the opponent team may still answer the score. */}
      {!locked && !upcoming && !contested && !match.scoreAnswerBy ? (
        <ConfirmButton
          label="Valider le match"
          title="Valider le match ?"
          message="Le score sera figé tout de suite, sans attendre la validation automatique, et les notes s’ouvriront. Les stats restent modifiables jusqu’à la fin des notes : les buts qui manquent pourront encore être ajoutés."
          confirmLabel="Valider le match"
          icon="check"
          size="sm"
          loading={validate.isPending}
          disabled={!savedScore}
          onConfirm={doValidate}
        />
      ) : null}
      <ConfirmButton
        label="Supprimer"
        title="Supprimer ce match ?"
        message="Le match, ses stats et les notes données dessus seront effacés, avec les badges et succès qu’il débloquait. C’est définitif."
        confirmLabel="Supprimer le match"
        variant="danger"
        size="sm"
        loading={remove.isPending}
        onConfirm={doDelete}
      />
    </View>
  ) : // #269: a friend registered this player; until the match is validated, they can leave it.
  match.mySide && !locked ? (
    <ConfirmButton
      label="Me retirer de ce match"
      title="Te retirer de ce match ?"
      message="Tu n’apparaîtras plus dans ce match, et tes stats dessus seront effacées. Fais-le si tu ne l’as pas joué."
      confirmLabel="Me retirer"
      variant="danger"
      size="sm"
      loading={withdraw.isPending}
      onConfirm={doWithdraw}
    />
  ) : null;

  return (
    <Screen insideTabs>
      {/* The avatar top right like on every page; the creator's actions on their own line. */}
      <PageHeader leading={<BackButton fallback={back} />} action={<MyAvatarLink />}>
        <Title subtitle={upcoming ? 'Match à venir' : 'Le score et les stats de chaque joueur'}>
          Feuille de match
        </Title>
      </PageHeader>
      {creatorActions}
      {toast}
      {/* #393: a score to confirm or contested opens the page here, its answer under it. */}
      <ScrollAnchor id={anchors.score}>
        <View className={wide ? 'gap-6' : 'gap-5'}>
          {board}
          {/* Under the board, where the score and the stats are entered (#45). */}
          {/* #270: the opponent team picked by its code, or why the match is not verified. */}
          <OpponentNote match={stored} />
          {/* #297: contesting the score, answering, or waiting for the other team. */}
          <ScoreContestNote match={match} />
        </View>
      </ScrollAnchor>
      {upcoming || contested ? null : (
        <ValidationNote
          stage={locked ? 'validated' : match.scoreAgreed ? 'agreed' : 'open'}
          validatesAt={stored.validatesAt}
          statsCloseAt={statsOpen ? stored.statsCloseAt : null}
        />
      )}
      {/* #373: rating never waits for the stats. */}
      {locked && match.mySide && statsOpen ? (
        <View className="gap-2">
          <Button
            label="Noter les joueurs"
            icon="star"
            // This match straight away, not the list.
            onPress={() =>
              router.push({
                pathname: '/rate',
                params: { match: match.id!, ...focusParams(undefined) },
              })
            }
          />
          <Text className="text-center font-body text-xs text-ink-muted">
            Pas besoin d’attendre les stats : tu peux les compléter après.
          </Text>
        </View>
      ) : null}
      {/* #350, #373: a player who does not manage their side gives their own stats. */}
      {myId && match.mySide && !manages.has(match.mySide) && savedScore && statsOpen ? (
        <ScrollAnchor id={anchors.myStats}>
          <MyStatsAnswer
            key={JSON.stringify(myDeclaration ?? savedStats[myId] ?? null)}
            matchId={match.id!}
            statCodes={statCodes}
            scored={match.mySide === 'A' ? savedScore.a : savedScore.b}
            askedBy={myRequest?.askedBy ? nameOf(myRequest.askedBy) : undefined}
            accepted={savedStats[myId]}
            declared={myDeclaration}
            corrected={match.statsCorrected === true}
          />
        </ScrollAnchor>
      ) : null}
      <Columns>
        <>{statsOf(leftKey)}</>
        <>{statsOf(rightKey)}</>
      </Columns>
      {/* US-55: how each side played together, once the score is in. */}
      {match.id ? <TeamRatingPanel matchId={match.id} /> : null}
      {/* US-52: the creator sends each guest the link to take back their profile. */}
      <GuestClaimsPanel match={match} />
      {/* #210: until kickoff, the manager of a side adds guests and takes out absents. */}
      <LineupPanel match={match} />
      {/* US-54: before the match, its players invite their friends to a side. */}
      {match.canInvite ? <MatchInvitePanel match={match} /> : null}
    </Screen>
  );
}

/**
 * A stat column: the same width in the heading and in every row, so they line up (#45). Wide
 * enough for a stepper while the stats are entered, for a number and its heading otherwise, so
 * the names keep their room on a phone.
 */
const STAT_COLUMN = 'w-20 items-center';
