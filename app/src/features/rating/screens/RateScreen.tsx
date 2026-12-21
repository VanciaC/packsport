import { type Href, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, Text, View } from 'react-native';

import { FirstTip, MyAvatarLink } from '@/features/account';
import { MatchCard, type MyMatch, useMyMatches } from '@/features/match';
import { TeamRatingPanel, useMatchTeamRatings } from '@/features/team';
import { useSport } from '@/features/sport';
import type { components } from '@/shared/api/schema';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { agree, agreeAll } from '@/shared/grammar';
import { anchors, targets } from '@/shared/links';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  BackButton,
  Button,
  CountdownBadge,
  EqualGrid,
  focusParams,
  Icon,
  type IconName,
  Label,
  NATIVE_DRIVER,
  Notice,
  NewsPanel,
  PageHeader,
  Panel,
  Scoreboard,
  ScoreBoxes,
  Screen,
  SectionSlide,
  SectionStage,
  sheetState,
  SportTabs,
  Title,
  Toggle,
  useReducedMotion,
  useSectionSwipe,
  useSwipe,
  useWideLayout,
} from '@/shared/ui';

import { useMatchesToRate, useRatePlayer, useSkipPlayer } from '../api/useMatchesToRate';
import { ManOfTheMatchVote } from '../components/ManOfTheMatchVote';
import { ProgressAvatars } from '../components/ProgressAvatars';
import { RadarBadge } from '../components/RadarBadge';
import { RatingSlider } from '../components/RatingSlider';
import { categoryLabel } from '../model/categoryLabel';
import { keyboardStep } from '../model/keyboardStep';
import { waitingTitle } from '../model/waitingFor';
import { closedEarly } from '../model/earlyClosure';
import { formatRating } from '../model/cardDisplay';
import {
  EXPRESS_VOTES,
  expressAverage,
  expressScores,
  type ExpressVote,
  matchStats,
  usualOverall,
  usualScores,
} from '../model/expressRating';
import type { RadarLine } from '../model/myCard';
import {
  afterSave,
  firstToRate,
  initialStatus,
  matchOutcome,
  playedOn,
  radarAverage,
  startingScores,
  teamName,
  type RatingCategory,
  type Scores,
  type TeammateStatus,
} from '../model/rateMatch';

type MatchToRate = components['schemas']['MatchToRateResponse'];
type Teammate = components['schemas']['RateablePlayerResponse'];
type Category = RatingCategory & { name?: string };
/** One teammate's values, and whether the rater signs them (US-58). */
type Rating = { scores: Scores; signed: boolean };

/**
 * "Noter" (#128, US-20): the player rates the teammates of a match they can still rate, one by
 * one, after the mock-up "Noter le match". The player picks the match first, even when only one
 * is open: a match opened by itself had no way back to the list. Each rating is sent when moving
 * on, so leaving halfway keeps what was done.
 */
export function RateScreen() {
  const { colors } = useTheme();
  const matches = useMatchesToRate();
  const sport = useSport(DEFAULT_SPORT);
  // The player's matches, for the cards of the list: the same as in "Mes matchs" (#45).
  const mine = useMyMatches();
  const wide = useWideLayout();
  // #393: a link names the match to rate ("Du nouveau !", a push). The match picked by hand
  // stays until a new link (another match or `at`) opens the page, like the tabs of "Mes matchs".
  const { match: linked, at } = useLocalSearchParams<{ match?: string; at?: string }>();
  const [picked, setPicked] = useState<{ id: string | null; link: string } | null>(null);
  const link = `${linked ?? ''}|${at ?? ''}`;
  const chosenId = picked?.link === link ? picked.id : (linked ?? null);
  const setChosenId = (id: string | null) => setPicked({ id, link });
  // The tabs stay mounted: leaving the page closes the match, so "Noter" opens on the list.
  useFocusEffect(useCallback(() => () => setPicked({ id: null, link }), [link]));
  // #244: the matches that left the list before their deadline: everyone had voted.
  const [validated, setValidated] = useState<MatchToRate[]>([]);
  const previous = useRef<MatchToRate[]>([]);
  useEffect(() => {
    if (!matches.data) return;
    const gone = closedEarly(previous.current, matches.data, new Date());
    if (gone.length > 0) setValidated(gone);
    previous.current = matches.data;
  }, [matches.data]);

  if (matches.isPending || sport.isPending || mine.isPending) {
    return (
      <Screen insideTabs>
        <Header />
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement des matchs" />
      </Screen>
    );
  }
  const categories: Category[] = (sport.data?.ratingCategories ?? []).map((category) => ({
    code: category.code ?? '',
    name: category.name,
    inRadar: category.inRadar ?? true,
  }));
  if (matches.isError || sport.isError || categories.length === 0) {
    return (
      <Screen insideTabs>
        <Header />
        <Notice tone="error" message="Les matchs à noter n’ont pas pu être chargés. Réessaie." />
      </Screen>
    );
  }

  const list = matches.data ?? [];
  const chosen = list.find((match) => match.matchId === chosenId);
  if (chosen) {
    return (
      <RateMatch
        // A new match starts a new flow, with its own progress.
        key={chosen.matchId}
        match={chosen}
        categories={categories}
        sheet={(mine.data ?? []).find((candidate) => candidate.id === chosen.matchId)}
        onBack={() => setChosenId(null)}
      />
    );
  }

  return (
    <Screen insideTabs>
      <Header />
      {/* #392: the matches waiting for my ratings. */}
      <NewsPanel pages={['rate']} />
      {validated.map((match) => (
        <Notice
          key={match.matchId}
          tone="success"
          message={`Tout le monde a voté : les notes du match du ${playedOn(match.playedAt)} sont validées.`}
        />
      ))}
      {list.length === 0 ? (
        <Notice
          tone="info"
          message="Rien à noter pour l’instant. Dès que le score d’un de tes matchs est saisi, tu as 72 h pour noter tes coéquipiers."
        />
      ) : (
        <View className="w-full gap-5">
          <Label>Choisis un match</Label>
          {/* Two equal columns on a wide window (#146): every card has the same size (#45). */}
          <EqualGrid columns={wide ? 2 : 1}>
            {/* The same card as in "Mes matchs" (#45), the line of who is left to rate under it. */}
            {list.flatMap((match) => {
              const card = (mine.data ?? []).find((candidate) => candidate.id === match.matchId);
              return card
                ? [
                    <MatchCard
                      key={match.matchId}
                      match={card}
                      badge={
                        match.closesAt ? (
                          <CountdownBadge
                            until={match.closesAt}
                            prefix="Plus que"
                            closedLabel="Notes fermées"
                            what="pour noter"
                          />
                        ) : null
                      }
                      footer={<RateStatus match={match} />}
                      onPress={() => setChosenId(match.matchId ?? null)}
                    />,
                  ]
                : [];
            })}
          </EqualGrid>
        </View>
      )}
    </Screen>
  );
}

/**
 * The page's header, the avatar top right like on every page. `leading`: the arrow back to the
 * list of matches; `extra`: before the avatar, on a wide window.
 */
function Header({
  subtitle,
  leading,
  extra,
}: {
  subtitle?: string;
  leading?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <PageHeader
      leading={leading}
      action={
        extra ? (
          <View className="flex-row items-center gap-3">
            {extra}
            <MyAvatarLink />
          </View>
        ) : (
          <MyAvatarLink />
        )
      }
    >
      <Title subtitle={subtitle}>Note tes potes</Title>
    </PageHeader>
  );
}

/**
 * Under a match's card in the list (#45): how many teammates are left to rate, or that all
 * are rated and can still be changed.
 */
function RateStatus({ match }: { match: MatchToRate }) {
  const { colors } = useTheme();
  // The other players who have not finished: rating closes once there is none (#244).
  const others = match.stillRating ?? 0;
  const left = match.leftToRate ?? 0;
  const total = match.teammates?.length ?? 0;
  // #183: "coéquipières" when every teammate left to rate is a woman.
  const leftSexes = (match.teammates ?? [])
    .filter((teammate) => teammate.given == null && !teammate.skipped)
    .map((teammate) => teammate.sex);
  return (
    <View className="flex-row items-center gap-3">
      {left === 0 ? (
        <View className="flex-1 flex-row items-center gap-2">
          <Icon name="check" color={colors.success} size={18} strokeWidth={3} />
          <Text className="font-display-bold text-base uppercase text-success">Tout est noté</Text>
          <Text numberOfLines={1} className="flex-shrink font-body text-sm text-ink-muted">
            {others > 0 ? `· en attente de ${others}` : '· tu peux modifier'}
          </Text>
        </View>
      ) : (
        <View className="flex-1 flex-row items-center gap-2">
          <View className="h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5">
            <Text className="font-display-bold text-sm text-on-brand">{left}</Text>
          </View>
          <Text className="font-display-bold text-base uppercase text-brand">
            {left > 1
              ? agreeAll(leftSexes, 'coéquipiers à noter', 'coéquipières à noter')
              : agreeAll(leftSexes, 'coéquipier à noter', 'coéquipière à noter')}
          </Text>
          <Text className="font-body text-sm text-ink-muted">sur {total}</Text>
        </View>
      )}
      <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
    </View>
  );
}

/**
 * How many players rating still waits for (#244), under the scoreboard: a number, never who (the
 * players asked for the count only). Rating closes, and the cards change, as soon as nobody is
 * left; otherwise at the end of the countdown. When the player is not done either, it says what
 * finishing means: every teammate rated or skipped, and their own team rated.
 */
function WaitingBanner({ match }: { match: MatchToRate }) {
  const { colors } = useTheme();
  const finished = match.finished ?? false;
  const title = waitingTitle(match.stillRating ?? 0, finished);
  if (!title) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-3 rounded-2xl border border-dashed border-brand bg-raised px-4 py-3"
    >
      <Icon name="clock" size={26} color={colors.brand} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-display-bold text-base uppercase leading-5 text-brand">{title}</Text>
        <Text className="font-body text-xs text-ink-muted">
          {!finished
            ? 'Note ou passe chaque coéquipier, puis note ton équipe : dès que tout le monde a fini, les notes sont validées.'
            : 'Dès qu’ils ont fini, les notes sont validées ; sinon à la fin du chrono. Relance-les !'}
        </Text>
      </View>
    </View>
  );
}

const OUTCOME = {
  win: 'Victoire',
  draw: 'Match nul',
  loss: 'Défaite',
} as const;

/**
 * The match as the shared scoreboard (#45), like on the match's page: the player's team on the
 * left, the score in the middle with the result under it, the deadline as the badge.
 */
function Scoreline({ match }: { match: MatchToRate }) {
  const wide = useWideLayout();
  const periods = match.score ?? [];
  const outcome = matchOutcome(periods);
  // "Ton équipe" above a team's own name; nothing above the default one, it already says it.
  const side = (name: string | undefined, mine: boolean) => ({
    name: teamName(name, mine),
    tag: mine && name?.trim() ? 'Ton équipe' : undefined,
    mine,
    // #175: the crest and colour of the team the side came from.
    crestUri: apiUrl(mine ? match.myCrestUrl : match.otherCrestUrl),
    color: mine ? match.myColor : match.otherColor,
  });
  return (
    <Scoreboard
      meta={[playedOn(match.playedAt), match.location].filter(Boolean).join(' · ')}
      badge={
        match.closesAt ? (
          <CountdownBadge
            until={match.closesAt}
            prefix="Plus que"
            closedLabel="Notes fermées"
            what="pour noter"
          />
        ) : null
      }
      left={side(match.myTeamName, true)}
      right={side(match.otherTeamName, false)}
      center={<ScoreBoxes periods={toBoxes(periods)} size={wide ? 'lg' : 'md'} />}
      result={outcome ? { label: OUTCOME[outcome], tone: outcome } : null}
    />
  );
}

/** The score for the boxes, the player's side on the left. */
function toBoxes(periods: MatchToRate['score']) {
  return (periods ?? []).map((period) => ({ left: period.mine ?? 0, right: period.other ?? 0 }));
}

function RateMatch({
  match,
  categories,
  sheet,
  onBack,
}: {
  match: MatchToRate;
  categories: Category[];
  /** The same match in "Mes matchs": whether its stats are open, and who enters them. */
  sheet?: MyMatch;
  /** Back to the list of matches to rate. */
  onBack: () => void;
}) {
  const router = useRouter();
  // #244: the team rating may be the last one everybody waited for. Rating then closes, and the
  // list of matches to rate, fetched again, no longer has this one: the list says it is validated.
  const teamRatings = useMatchTeamRatings(match.matchId);
  const closedNow = teamRatings.data?.closedEarly === true;
  const { refetch: refetchToRate } = useMatchesToRate();
  useEffect(() => {
    if (closedNow) void refetchToRate();
  }, [closedNow, refetchToRate]);
  // A team rating sent may finish the player: who is left to finish is fetched again.
  useEffect(() => {
    if (teamRatings.dataUpdatedAt) void refetchToRate();
  }, [teamRatings.dataUpdatedAt, refetchToRate]);
  const wide = useWideLayout();
  const teammates = match.teammates ?? [];
  // The opponents follow the teammates, optional (US-22): one squad to go through.
  const squad = [...teammates, ...(match.opponents ?? [])];
  const [statuses, setStatuses] = useState<TeammateStatus[]>(() =>
    squad.map((player, index) => initialStatus(player, index >= teammates.length)),
  );
  const [current, setCurrentIndex] = useState(() => firstToRate(statuses));
  // Which way the next teammate slides in: from the right going on, from the left going back.
  const [direction, setDirection] = useState<1 | -1>(1);
  const setCurrent = (index: number) => {
    setDirection(index >= current ? 1 : -1);
    setCurrentIndex(index);
  };
  // Three sections (#45): rating the teammates, the man of the match, then the team.
  const [tab, setTabValue] = useState<Section>('rate');
  // Which way the new section slides in, like the teammates.
  const [sectionDirection, setSectionDirection] = useState<1 | -1>(1);
  const setTab = (next: Section) => {
    setSectionDirection(SECTIONS.indexOf(next) >= SECTIONS.indexOf(tab) ? 1 : -1);
    setTabValue(next);
  };
  const rate = useRatePlayer();
  const skipping = useSkipPlayer();
  const [error, setError] = useState<string | null>(null);
  // "Notes de Bob enregistrées", shown while the player moves on to the next one.
  const [saved, setSaved] = useState<string | null>(null);

  const mark = (status: TeammateStatus) =>
    statuses.map((previous, index) => (index === current ? status : previous));

  /** Sends the current teammate's ratings; the new statuses, or null on an error. */
  const save = async ({ scores, signed }: Rating): Promise<TeammateStatus[] | null> => {
    const teammate = squad[current];
    if (!teammate?.playerId || !match.matchId) return null;
    const message = await rate.mutateAsync({
      matchId: match.matchId,
      playerId: teammate.playerId,
      scores,
      signed,
    });
    if (message !== null) {
      setError(message);
      return null;
    }
    const next = mark('rated');
    setStatuses(next);
    return next;
  };

  const moveOn = (next: TeammateStatus[]) => {
    setError(null);
    // Never off to the other tab here (#45): only "Valider toutes mes notes" ends the rating.
    const index = afterSave(next, current);
    if (index !== null) setCurrent(index);
  };

  /** "Valider": saves this teammate only, then the next one. True once saved. */
  const validate = async (rating: Rating): Promise<boolean> => {
    const next = await save(rating);
    if (next === null) return false;
    setSaved(`Notes de ${squad[current]?.displayName ?? 'ce joueur'} enregistrées`);
    moveOn(next);
    return true;
  };

  /** "Pas assez vu" (US-21): remembered by the API, so the teammate stays skipped on return. */
  const skip = async () => {
    const teammate = squad[current];
    if (!teammate?.playerId || !match.matchId) return;
    const message = await skipping.mutateAsync({
      matchId: match.matchId,
      playerId: teammate.playerId,
    });
    if (message !== null) {
      setError(message);
      return;
    }
    const next = mark('skipped');
    setStatuses(next);
    setSaved(null);
    moveOn(next);
  };

  /**
   * "Valider toutes mes notes": the ratings are done, on to the man of the match. The current
   * teammate is saved first when the player changed a slider without validating them.
   */
  // The current teammate's sliders when moved and not validated yet, kept by the form.
  const pending = useRef<Rating | null>(null);
  const finish = async () => {
    const changed = pending.current;
    if (changed !== null && (await save(changed)) === null) return;
    setError(null);
    setSaved(null);
    setTab('motm');
  };

  const go = (index: number) => {
    setError(null);
    setSaved(null);
    setCurrent(index);
  };

  // Swiping the page changes section: with one finger outside the teammate's sheet (which swipes
  // from teammate to teammate) and its sliders, with two fingers anywhere, or the trackpad (#56).
  // #289: here two fingers change section, not tab.
  const sectionSwipe = useSectionSwipe({
    sections: SECTIONS,
    current: tab,
    onChange: (next) => {
      setError(null);
      setSaved(null);
      setTab(next);
    },
    oneFinger: true,
  });

  // #373: the stats stay open while the match is rated. The side whose stats I enter, mine first.
  const managed = sheet?.statsOpen ? (sheet.canManage ?? []) : [];
  const statsSide = managed.find((side) => side === sheet?.mySide) ?? managed[0];
  const openSheet = (matchId: string) => {
    const { pathname, params } = targets.match(matchId);
    const focus = statsSide ? anchors.stats(statsSide) : undefined;
    router.push({ pathname, params: { ...params, ...focusParams(focus) } } as Href);
  };

  // An arrow back and the title, "Changer de match" on the right; the match as a big
  // scoreboard under them, the deadline on its corner; then the two tabs (#45).
  const header = (
    <View className="gap-4">
      <Header
        subtitle="Anonymes, sauf si tu signes"
        leading={<BackButton label="Retour aux matchs" onPress={onBack} />}
        // On a phone the arrow back says it already, and the title keeps its room.
        extra={
          wide ? (
            <Button label="Changer de match" variant="secondary" size="sm" onPress={onBack} />
          ) : undefined
        }
      />
      <Scoreline match={match} />
      {match.matchId ? (
        <View className="flex-row">
          <Button
            label={statsSide ? 'Compléter les stats' : 'Voir la feuille de match'}
            icon={statsSide ? 'ball' : undefined}
            variant="secondary"
            size="sm"
            onPress={() => openSheet(match.matchId!)}
          />
        </View>
      ) : null}
      <WaitingBanner match={match} />
    </View>
  );

  const ratedCount = statuses
    .slice(0, teammates.length)
    .filter((status) => status === 'rated').length;
  const tabs = (
    <SportTabs
      tabs={[
        {
          value: 'rate',
          label: agreeAll(
            squad.map((player) => player.sex),
            'Noter les joueurs',
            'Noter les joueuses',
          ),
          short: agreeAll(
            squad.map((player) => player.sex),
            'Joueurs',
            'Joueuses',
          ),
          icon: 'star',
          detail: `${ratedCount}/${teammates.length} ${agreeAll(
            teammates.map((teammate) => teammate.sex),
            'notés',
            'notées',
          )}`,
        },
        {
          value: 'motm',
          // Neutral (#183): the vote may elect a man or a woman.
          label: 'MVP du match',
          short: 'MVP',
          icon: 'trophy',
          detail: 'Ton vote',
        },
        {
          value: 'team',
          label: 'Note d’équipe',
          short: 'Équipe',
          icon: 'team',
          detail: 'Jeu collectif',
        },
      ]}
      value={tab}
      onChange={setTab}
    />
  );

  const allDone = !statuses.includes('todo');
  // Apart from the teammate's sheet (#45): validating one teammate never ends the rating, this
  // does, once the player is done with them. Beside the tiles on a wide window, under the sheet
  // on a phone, where it comes after the last slider.
  const finishButton = (
    <Button
      label="Valider toutes mes notes"
      variant={allDone ? 'primary' : 'secondary'}
      size={wide ? 'sm' : 'md'}
      onPress={finish}
      disabled={rate.isPending}
    />
  );
  return (
    <Screen insideTabs>
      <View className={`grow ${wide ? 'gap-6' : 'gap-5'}`} {...sectionSwipe}>
        {header}
        {/* #56: the page keeps its height as the section changes, and scrolls up smoothly if needed. */}
        <SectionStage section={tab} header={tabs} gap={wide ? 24 : 20}>
          <SectionSlide key={tab} direction={sectionDirection}>
            {tab === 'team' ? (
              match.matchId ? (
                <TeamRatingPanel matchId={match.matchId} />
              ) : null
            ) : tab === 'motm' ? (
              <>
                {match.matchId ? <ManOfTheMatchVote matchId={match.matchId} /> : null}
                <View className="flex-row flex-wrap gap-3">
                  <Button
                    label="Voir ma carte"
                    variant="secondary"
                    size="sm"
                    onPress={() => router.push('/card')}
                  />
                  <Button
                    label="Noter un autre match"
                    variant="secondary"
                    size="sm"
                    onPress={onBack}
                  />
                </View>
              </>
            ) : squad.length === 0 ? (
              <Panel title="Personne à noter">
                <Text className="font-body text-base text-ink">
                  Personne à noter pour ce match.
                </Text>
                <View className="flex-row flex-wrap gap-3">
                  <Button label="Voter pour le MVP du match" onPress={() => setTab('motm')} />
                </View>
              </Panel>
            ) : (
              <>
                <ProgressAvatars
                  players={squad.map((teammate) => ({
                    id: teammate.playerId ?? '',
                    name: teammate.displayName ?? '',
                    photoUri: apiUrl(teammate.photoUrl),
                    sex: teammate.sex,
                  }))}
                  statuses={statuses}
                  opponentFrom={teammates.length}
                  current={current}
                  onSelect={go}
                  action={wide ? finishButton : undefined}
                />
                <TeammateForm
                  // A new teammate starts from their own values, and slides in.
                  key={squad[current]?.playerId}
                  teammate={squad[current]!}
                  position={
                    current < teammates.length
                      ? `${agree(squad[current]?.sex, 'Joueur', 'Joueuse')} ${current + 1}/${teammates.length}`
                      : 'Adversaire · facultatif'
                  }
                  direction={direction}
                  validated={statuses[current] === 'rated'}
                  skipped={statuses[current] === 'skipped'}
                  categories={categories}
                  sending={rate.isPending || skipping.isPending}
                  error={error}
                  saved={saved}
                  onSubmit={validate}
                  onSkip={skip}
                  onPending={(rating) => {
                    pending.current = rating;
                  }}
                  onPrevious={current > 0 ? () => go(current - 1) : undefined}
                  onNext={current < squad.length - 1 ? () => go(current + 1) : undefined}
                />
                {wide ? null : finishButton}
              </>
            )}
          </SectionSlide>
        </SectionStage>
      </View>
    </Screen>
  );
}

const SECTIONS = ['rate', 'motm', 'team'] as const;
type Section = (typeof SECTIONS)[number];

/**
 * The sheet of one teammate (#153), like a player picked in a sports game: on the left their
 * card (photo, name, the radar drawing itself as the sliders move, the average in a yellow
 * block like the card's overall rating), on the right one slider per category and the buttons.
 * It slides in from the side the player is going to, with a spring.
 */
function TeammateForm({
  teammate,
  position,
  direction,
  validated,
  skipped,
  categories,
  sending,
  error,
  saved,
  onSubmit,
  onSkip,
  onPending,
  onPrevious,
  onNext,
}: {
  teammate: Teammate;
  /** "Joueur 3/9" ("Joueuse", #183), or "Adversaire · facultatif" (US-22): who this player is. */
  position: string;
  direction: 1 | -1;
  /** Already rated: the sliders stay locked until "Modifier" (#245). */
  validated: boolean;
  /** "Pas assez vu" (US-21): the sheet stays greyed and locked until "Noter quand même". */
  skipped: boolean;
  categories: Category[];
  sending: boolean;
  error: string | null;
  /** "Notes de Bob enregistrées", after the teammate before was validated. */
  saved: string | null;
  /** Saves this teammate only; true once saved. */
  onSubmit: (rating: Rating) => Promise<boolean>;
  onSkip: () => void;
  /** This teammate's rating while changed and not saved yet, else null. */
  onPending: (rating: Rating | null) => void;
  /** The teammate before or after, without rating this one; undefined at the ends. */
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const wide = useWideLayout();
  const reduced = useReducedMotion();
  const { colors } = useTheme();
  // A one-finger swipe anywhere on the sheet changes teammate (#45, #228), except on a slider,
  // which keeps the touches aimed at it; two fingers are left to the page, to change section.
  const swipe = useSwipe({ onPrevious, onNext });
  // What was last saved, to tell whether the sliders moved since.
  // #374: a player not rated yet starts from their card ("Comme d'hab"), not one flat value.
  const [initial, setInitial] = useState<Scores>(() =>
    teammate.given != null
      ? startingScores(categories, teammate.given)
      : usualScores(categories, teammate.usual),
  );
  const [scores, setScores] = useState<Scores>(initial);
  // #374: the three buttons first; "Affiner" opens the radar and the sliders in place.
  const [refining, setRefining] = useState(false);
  // US-58: anonymous by default; a signed rating stays signed when changed.
  const [signedBefore, setSignedBefore] = useState(() => teammate.signed === true);
  const [signed, setSigned] = useState(signedBefore);
  const changed =
    signed !== signedBefore ||
    categories.some((category) => scores[category.code] !== initial[category.code]);
  // #245: a validated player is locked until "Modifier"; then "Valider" waits for a change.
  const [editing, setEditing] = useState(false);
  const sheet = sheetState(validated, editing, changed);
  // Skipped, the sheet is greyed and locked like a rating; unlocked, a first rating as it is.
  const resting = skipped && !editing;
  const locked = sheet.locked || resting;
  const canValidate = sheet.canValidate && !resting;
  const submitWith = async (values: Scores) => {
    if (!(await onSubmit({ scores: values, signed }))) return;
    setInitial(values);
    setScores(values);
    setSignedBefore(signed);
    setEditing(false);
  };
  const submit = () => submitWith(scores);
  /**
   * #374: a button of the express rating. Closed, one tap rates the player and moves on; open,
   * it presets the radar, which the player then adjusts.
   */
  const pick = (vote: ExpressVote) => {
    const values = expressScores(categories, teammate.usual, vote);
    if (!refining) {
      void submitWith(values);
      return;
    }
    if (validated) setEditing(true);
    setScores(values);
  };
  useEffect(
    () => onPending(changed ? { scores, signed } : null),
    [changed, scores, signed, onPending],
  );
  const name = teammate.displayName ?? '';
  const radar = categories.filter((category) => category.inRadar);
  const lines: RadarLine[] = radar.map((category) => ({
    code: category.code,
    ...categoryLabel(category.code, category.name),
    value: scores[category.code] ?? null,
    rating: scores[category.code] ?? null,
    raterCount: 1,
    shown: true,
    selfValue: null,
    selfRating: null,
    gapRating: null,
    change: null,
  }));

  // The entrance: from the side the player is going to, with a small overshoot.
  const [enter] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    // Reduced motion is known after the first render: the sheet then simply shows.
    if (reduced) {
      enter.setValue(1);
      return;
    }
    Animated.spring(enter, {
      toValue: 1,
      speed: 14,
      bounciness: 7,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [enter, reduced]);
  const slide = {
    opacity: enter,
    transform: [
      {
        translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [48 * direction, 0] }),
      },
    ],
  };

  // #228: on each side of the sheet, centred on its height and over its edge, outside the
  // sliding sheet so they stay put while the next player comes in. Hidden at the ends.
  const size = wide ? 44 : 32;
  // Room around the sheet so the arrows sit across its edge, inside the screen's margin.
  const gutter = wide ? 12 : 0;
  const arrow = (direction: 'previous' | 'next', go?: () => void) =>
    go ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={direction === 'previous' ? 'Joueur précédent' : 'Joueur suivant'}
        onPress={go}
        hitSlop={8}
        style={{
          position: 'absolute',
          top: '50%',
          marginTop: -size / 2,
          width: size,
          height: size,
          ...(direction === 'previous'
            ? { left: gutter - size / 2 }
            : { right: gutter - size / 2 }),
        }}
        className="z-10 items-center justify-center rounded-full border-2 border-line bg-surface shadow-sm active:border-brand"
      >
        <View style={direction === 'previous' ? { transform: [{ scaleX: -1 }] } : undefined}>
          <Icon name="chevron-right" size={wide ? 22 : 16} color={colors.ink} />
        </View>
      </Pressable>
    ) : null;

  /** A small round arrow beside the avatar, on a phone; an empty place at the ends. */
  const stepButton = (direction: 'previous' | 'next', go?: () => void) =>
    go ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={direction === 'previous' ? 'Joueur précédent' : 'Joueur suivant'}
        onPress={go}
        hitSlop={6}
        className="h-9 w-9 items-center justify-center rounded-full border-2 border-line bg-canvas active:border-brand"
      >
        <View style={direction === 'previous' ? { transform: [{ scaleX: -1 }] } : undefined}>
          <Icon name="chevron-right" size={16} color={colors.ink} />
        </View>
      </Pressable>
    ) : (
      <View className="h-9 w-9" />
    );

  // #228: the arrow keys on the web, unless typing or adjusting something.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const step = keyboardStep(
        event.key,
        target
          ? {
              tagName: target.tagName,
              isContentEditable: target.isContentEditable,
              role: target.getAttribute?.('role'),
            }
          : null,
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey,
      );
      const go = step === -1 ? onPrevious : step === 1 ? onNext : undefined;
      if (!go) return;
      event.preventDefault();
      go();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPrevious, onNext]);
  // The tip last dragged on the badge: lit until another is taken.
  const [picked, setPicked] = useState(-1);

  // #374: the yellow block says what the player usually gets in the express view, and the live
  // average of the radar once refining, like before.
  const usualMean = usualOverall(categories, teammate.usual);
  const average = (
    <View className="items-center rounded-xl bg-highlight px-4 py-1.5">
      <Text className="font-display text-3xl leading-9 text-on-highlight">
        {refining
          ? formatRating(radarAverage(categories, scores))
          : usualMean === null
            ? '–'
            : formatRating(usualMean)}
      </Text>
      <Text className="font-body-bold text-[10px] uppercase tracking-widest text-on-highlight">
        {refining ? 'Moyenne' : usualMean === null ? 'Pas de carte' : 'D’habitude'}
      </Text>
    </View>
  );
  const radarSize = 124;
  const drag = (index: number, value: number) => {
    const code = radar[index]?.code;
    if (code && !locked) setScores({ ...scores, [code]: value });
  };
  // Skipped: the player's card is greyed, the arrows to the others stay as they are.
  const dim = resting ? 'opacity-40' : '';

  // #374: what the player did in this match, so nobody needs to remember it to rate them.
  const stats = matchStats(teammate.stats);
  const matchBlock = (
    <View className={`gap-1 rounded-2xl bg-raised px-3 py-2.5 ${dim}`}>
      <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
        Son match
      </Text>
      {stats ? (
        <View className="flex-row items-center gap-5">
          <MatchStat icon="ball" value={stats.goals} word={stats.goals > 1 ? 'buts' : 'but'} />
          <MatchStat
            icon="boot"
            value={stats.assists}
            word={stats.assists > 1 ? 'passes déc.' : 'passe déc.'}
          />
        </View>
      ) : (
        <Text className="font-body-semibold text-sm text-ink-muted">
          {`Pas de stats saisies : ${agree(teammate.sex, 'note-le', 'note-la')} sur son jeu`}
        </Text>
      )}
    </View>
  );

  // Compact on a wide window (#45): the avatar beside the name, the average on the same line,
  // so the sheet and the whole page hold in one screen.
  const wideCard = (
    // Swipe here, or use the side arrows or the keyboard's, to change teammate (#45, #228).
    <View className="items-center gap-3">
      <View className={`flex-row items-center gap-3 self-stretch ${dim}`}>
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <Avatar name={name} photoUri={apiUrl(teammate.photoUrl)} size={56} />
          <View className="min-w-0 flex-1">
            <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
              {position}
            </Text>
            <Text numberOfLines={1} className="font-display text-3xl uppercase text-ink">
              {name}
            </Text>
            {teammate.handle && teammate.handle !== name ? (
              <Text numberOfLines={1} className="font-body text-sm text-ink-muted">
                {teammate.handle}
              </Text>
            ) : null}
          </View>
          {average}
        </View>
      </View>
      <View className="self-stretch">{matchBlock}</View>
      {refining ? (
        <View style={{ width: 340 }} className={dim}>
          {/* #367: the profile's badge, with its labels; its tips are dragged to rate (#45). */}
          <RadarBadge
            lines={lines}
            selected={picked}
            onSelect={setPicked}
            accent="brand"
            maxRadius={96}
            onChange={drag}
          />
        </View>
      ) : null}
    </View>
  );
  // On a phone, like a player picked in a sports game: once refining, the radar drawing itself on
  // the left, the name and the live average on the right, in one band; the sliders follow.
  const phoneCard = (
    <View className="flex-row items-center gap-4">
      {refining ? (
        <View style={{ width: radarSize }} className={dim}>
          {/* Small on a phone: no labels, the dragged tip is named over it; the sliders follow. */}
          <RadarBadge
            lines={lines}
            selected={picked}
            onSelect={setPicked}
            accent="brand"
            compact={radarSize}
            onChange={drag}
          />
        </View>
      ) : (
        <View className={dim}>
          <Avatar name={name} photoUri={apiUrl(teammate.photoUrl)} size={64} />
        </View>
      )}
      <View className="min-w-0 flex-1 gap-1.5">
        <View className="flex-row items-center gap-2">
          {refining ? (
            <View className={dim}>
              <Avatar name={name} photoUri={apiUrl(teammate.photoUrl)} size={28} />
            </View>
          ) : null}
          <View className="flex-1" />
          {/* On a phone the arrows sit here, clear of the sliders; a swipe works too. */}
          {stepButton('previous', onPrevious)}
          {stepButton('next', onNext)}
        </View>
        {/* On its own line: beside the arrows, "Joueur 1/5" had room for "JOUE…" only. */}
        <View className={`gap-1.5 ${dim}`}>
          <Text
            numberOfLines={1}
            className="font-body-bold text-[11px] uppercase tracking-wider text-ink-muted"
          >
            {position}
          </Text>
          <Text numberOfLines={1} className="font-display text-3xl uppercase leading-8 text-ink">
            {name}
          </Text>
          <View className="self-start">{average}</View>
        </View>
      </View>
    </View>
  );
  const card = wide ? wideCard : phoneCard;
  const notSeen = agree(teammate.sex, 'Pas assez vu', 'Pas assez vue');
  const pronoun = agree(teammate.sex, 'Il', 'Elle');
  const question = refining
    ? 'Pars d’un bouton, puis ajuste chaque catégorie.'
    : validated && !editing
      ? `Ta note : ${formatRating(radarAverage(categories, initial))}. Un bouton la remplace.`
      : usualMean === null
        ? `${pronoun} a joué comment ?`
        : `${pronoun} a joué comment, par rapport à d’habitude ?`;

  // #374: the three buttons, each with the average it gives. "Mieux" stands out, like on the
  // mock-up; closed, a tap rates and moves on, so they are big.
  const voteOff = sending || resting;
  const voteButtons = (
    <View className={`flex-row gap-3 ${resting ? 'opacity-40' : ''}`}>
      {EXPRESS_VOTES.map(({ vote, label }) => {
        const value = formatRating(expressAverage(categories, teammate.usual, vote));
        const strong = vote === 'better';
        return (
          <Pressable
            key={vote}
            accessibilityRole="button"
            accessibilityLabel={`${label} : ${value}`}
            aria-disabled={voteOff}
            disabled={voteOff}
            onPress={() => pick(vote)}
            className={`flex-1 items-center justify-center gap-0.5 rounded-2xl border-2 ${
              refining ? 'h-16' : 'h-[88px]'
            } ${strong ? 'border-highlight bg-highlight' : 'border-line bg-raised active:border-brand'}`}
          >
            <Text
              className={`font-display text-2xl leading-7 ${strong ? 'text-on-highlight' : 'text-ink'}`}
            >
              {value}
            </Text>
            <Text
              numberOfLines={1}
              className={`font-body-bold text-sm ${strong ? 'text-on-highlight' : 'text-ink'}`}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  // "Affiner" opens the radar and the sliders in place; "Version express" closes them and puts
  // back what was last saved.
  const refineToggle = (
    <Pressable
      accessibilityRole="button"
      aria-expanded={refining}
      disabled={sending}
      onPress={() => {
        if (refining) {
          setScores(initial);
          setSigned(signedBefore);
          if (!skipped) setEditing(false);
        }
        setRefining(!refining);
      }}
      className="min-h-11 flex-row items-center gap-2 self-end rounded-full border border-line px-4 active:border-brand"
    >
      <Icon name={refining ? 'undo' : 'target'} size={16} color={colors.brand} />
      <Text className="font-body-semibold text-sm text-ink">
        {refining ? 'Version express' : 'Affiner'}
      </Text>
    </Pressable>
  );

  // Back to "Pas assez vu" without rating, the sliders as they were.
  const cancelButton = (
    <Button
      label="Annuler"
      variant="secondary"
      onPress={() => {
        setScores(initial);
        setSigned(signedBefore);
        setEditing(false);
      }}
      disabled={sending}
      fit
    />
  );
  const skipButton = (
    <Button label={notSeen} variant="secondary" onPress={onSkip} disabled={sending || locked} fit />
  );
  const rateAnywayButton = (
    <Button
      label="Noter quand même"
      variant="secondary"
      onPress={() => setEditing(true)}
      disabled={sending}
      fit
    />
  );

  const form = (
    <View className={wide ? 'justify-center gap-3' : 'gap-3'}>
      {resting ? (
        <View className="flex-row items-center gap-3 rounded-xl border border-dashed border-line bg-raised px-3 py-2.5">
          <Icon name="eye-off" color={colors['ink-muted']} size={20} />
          <Text className="min-w-0 flex-1 font-body text-sm text-ink-muted">
            <Text className="font-body-bold text-ink">{notSeen}</Text>
            {` : tu ne notes pas ${name}. Change d’avis tant que les notes sont ouvertes.`}
          </Text>
        </View>
      ) : null}
      {wide ? null : matchBlock}
      <Text className={`font-body-semibold text-base text-ink ${resting ? 'opacity-40' : ''}`}>
        {question}
      </Text>
      {voteButtons}
      {/* #371: the first time, how rating works, right under the buttons. */}
      <FirstTip tip="RATE" />
      {refining ? (
        <View className={`gap-1 ${resting ? 'opacity-40' : ''}`}>
          {categories.map((category) => (
            <RatingSlider
              inline
              key={category.code}
              code={category.code}
              apiName={category.name}
              inRadar={category.inRadar}
              value={scores[category.code]!}
              onChange={(value) => setScores({ ...scores, [category.code]: value })}
              disabled={locked}
            />
          ))}
        </View>
      ) : null}
      <View className={resting ? 'opacity-40' : ''}>
        <Toggle
          icon="pencil"
          label="Signer ma note"
          detail={
            signed
              ? `${name} verra ton nom et ta note.`
              : `Anonyme : ${name} ne saura pas que c’est toi.`
          }
          value={signed}
          onChange={setSigned}
          disabled={sending || resting || (refining && locked)}
        />
      </View>
      {error ? <Notice tone="error" message={error} /> : null}
      {saved && !error ? (
        <View className="flex-row items-center gap-2">
          <Icon name="check" color={colors.success} size={16} strokeWidth={3} />
          <Text className="font-body-semibold text-sm text-success">{saved}</Text>
        </View>
      ) : null}
      {/* One line each and widths set by the labels, so the buttons keep their size when
          "Valider" turns into "Modifier"; the player's name is already at the top of the sheet. */}
      {!refining ? (
        // #374: the express view, the buttons above rate; "Affiner" for the details.
        <View className="flex-row items-center justify-between gap-3">
          <View className="shrink">
            {resting ? rateAnywayButton : skipped ? cancelButton : skipButton}
          </View>
          {refineToggle}
        </View>
      ) : (
        <>
          {resting ? (
            rateAnywayButton
          ) : (
            <View className="flex-row gap-3">
              <View className="grow">{skipped ? cancelButton : skipButton}</View>
              <View className="grow">
                {locked ? (
                  <Button
                    label="Modifier"
                    variant="secondary"
                    onPress={() => setEditing(true)}
                    disabled={sending}
                    fit
                  />
                ) : (
                  <Button
                    label="Valider"
                    onPress={submit}
                    loading={sending}
                    disabled={!canValidate}
                    fit
                  />
                )}
              </View>
            </View>
          )}
          {refineToggle}
        </>
      )}
    </View>
  );

  return (
    <View style={{ paddingHorizontal: gutter }} {...swipe}>
      <Animated.View style={slide}>
        <View
          className={`rounded-[28px] border border-line bg-surface ${
            wide ? 'flex-row gap-6 px-8 py-4' : 'gap-4 p-4'
          }`}
        >
          {wide ? (
            <>
              <View className="min-w-0 flex-1 justify-center">{card}</View>
              <View className="min-w-0 flex-[1.4] justify-center">{form}</View>
            </>
          ) : (
            <>
              {card}
              {form}
            </>
          )}
        </View>
      </Animated.View>
      {wide ? arrow('previous', onPrevious) : null}
      {wide ? arrow('next', onNext) : null}
    </View>
  );
}

/** One stat of the player's match (#374): its icon, the number big, the word small. */
function MatchStat({ icon, value, word }: { icon: IconName; value: number; word: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-1.5">
      <Icon name={icon} size={18} color={colors.brand} />
      <Text className="font-display text-2xl leading-7 text-ink">{value}</Text>
      <Text className="font-body-semibold text-xs text-ink-muted">{word}</Text>
    </View>
  );
}
