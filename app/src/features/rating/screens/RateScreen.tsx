import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  type GestureResponderEvent,
  Pressable,
  Text,
  View,
} from 'react-native';

import { useSport } from '@/features/sport';
import type { components } from '@/shared/api/schema';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  BackButton,
  Button,
  CountdownBadge,
  EqualGrid,
  Icon,
  Label,
  NATIVE_DRIVER,
  Notice,
  Panel,
  ScoreBoxes,
  Screen,
  SportTabs,
  Title,
  useReducedMotion,
  useWideLayout,
} from '@/shared/ui';

import { useMatchesToRate, useRatePlayer } from '../api/useMatchesToRate';
import { ManOfTheMatchVote } from '../components/ManOfTheMatchVote';
import { ProgressAvatars } from '../components/ProgressAvatars';
import { RadarChart } from '../components/RadarChart';
import { RatingSlider } from '../components/RatingSlider';
import { categoryLabel } from '../model/categoryLabel';
import { formatRating } from '../model/cardDisplay';
import type { RadarLine } from '../model/myCard';
import {
  afterSave,
  firstToRate,
  matchOutcome,
  playedOn,
  radarAverage,
  scoreLine,
  startingScores,
  teamName,
  type RatingCategory,
  type Scores,
  type TeammateStatus,
} from '../model/rateMatch';

type MatchToRate = components['schemas']['MatchToRateResponse'];
type Teammate = components['schemas']['TeammateResponse'];
type Category = RatingCategory & { name?: string };

/**
 * "Noter" (#128, US-20): the player rates the teammates of a match they can still rate, one by
 * one, after the mock-up "Noter le match". With several matches open, the player picks one
 * first. Each rating is sent when moving on, so leaving halfway keeps what was done.
 */
export function RateScreen() {
  const { colors } = useTheme();
  const matches = useMatchesToRate();
  const sport = useSport(DEFAULT_SPORT);
  const wide = useWideLayout();
  const [chosenId, setChosenId] = useState<string | null>(null);

  if (matches.isPending || sport.isPending) {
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
  // A single match opens straight away; with several, the player picks one.
  const chosen = list.length === 1 ? list[0] : list.find((match) => match.matchId === chosenId);
  if (chosen) {
    return (
      <RateMatch
        // A new match starts a new flow, with its own progress.
        key={chosen.matchId}
        match={chosen}
        categories={categories}
        onBack={list.length > 1 ? () => setChosenId(null) : undefined}
      />
    );
  }

  return (
    <Screen insideTabs>
      <Header />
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
            {list.map((match) => (
              <MatchRow
                key={match.matchId}
                match={match}
                onPress={() => setChosenId(match.matchId ?? null)}
              />
            ))}
          </EqualGrid>
        </View>
      )}
    </Screen>
  );
}

function Header({ subtitle }: { subtitle?: string }) {
  return <Title subtitle={subtitle}>Note tes potes</Title>;
}

/**
 * One open match in the list (#45): the day, the match as a small scoreboard with the winning
 * score in green and the losing one in red, then how many teammates are left to rate. The
 * deadline is a notification pinned on the corner.
 */
function MatchRow({ match, onPress }: { match: MatchToRate; onPress: () => void }) {
  const { colors } = useTheme();
  const left = match.leftToRate ?? 0;
  const total = match.teammates?.length ?? 0;
  const when = [playedOn(match.playedAt), match.location].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${matchLine(match)}, ${left === 0 ? 'tout est noté' : `${left} sur ${total} à noter`}`}
      onPress={onPress}
      className="h-full gap-3 rounded-2xl border border-line bg-surface p-4 active:border-brand active:bg-raised"
    >
      <MatchTop when={when} closesAt={match.closesAt} />
      <View className="flex-row items-center gap-3">
        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 text-right font-display text-xl uppercase text-brand"
        >
          {teamName(match.myTeamName, true)}
        </Text>
        <ScoreBoxes periods={toBoxes(match.score)} size="sm" />
        <Text numberOfLines={1} className="min-w-0 flex-1 font-display text-xl uppercase text-ink">
          {teamName(match.otherTeamName, false)}
        </Text>
      </View>
      <View className="flex-row items-center gap-3 border-t border-line pt-3">
        {left === 0 ? (
          <View className="flex-1 flex-row items-center gap-2">
            <Icon name="check" color={colors.success} size={18} strokeWidth={3} />
            <Text className="font-display-bold text-base uppercase text-success">
              Tout est noté
            </Text>
            <Text className="font-body text-sm text-ink-muted">· tu peux modifier</Text>
          </View>
        ) : (
          <View className="flex-1 flex-row items-center gap-2">
            <View className="h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5">
              <Text className="font-display-bold text-sm text-on-brand">{left}</Text>
            </View>
            <Text className="font-display-bold text-base uppercase text-brand">
              {left > 1 ? 'coéquipiers à noter' : 'coéquipier à noter'}
            </Text>
            <Text className="font-body text-sm text-ink-muted">sur {total}</Text>
          </View>
        )}
        <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
      </View>
    </Pressable>
  );
}

/** The top line of a match card: the day on the left, the deadline on the right (#45). */
function MatchTop({ when, closesAt }: { when: string; closesAt?: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text
        numberOfLines={1}
        className="min-w-0 flex-1 font-body-bold text-xs uppercase tracking-widest text-ink-muted"
      >
        {when || 'Match'}
      </Text>
      {closesAt ? (
        <CountdownBadge
          until={closesAt}
          prefix="Plus que"
          closedLabel="Notes fermées"
          what="pour noter"
        />
      ) : null}
    </View>
  );
}

const OUTCOME = {
  win: { label: 'Victoire', className: 'text-success' },
  draw: { label: 'Match nul', className: 'text-ink-muted' },
  loss: { label: 'Défaite', className: 'text-danger' },
} as const;

/**
 * The match as a scoreboard (#45): the player's team first, in yellow, the score big in boxes
 * in the middle with the result under it, and the deadline as a notification on its corner.
 */
function Scoreline({ match }: { match: MatchToRate }) {
  const periods = match.score ?? [];
  const outcome = matchOutcome(periods);
  return (
    <View className="gap-1 rounded-[24px] border-2 border-brand bg-surface px-5 py-3">
      <MatchTop
        when={[playedOn(match.playedAt), match.location].filter(Boolean).join(' · ')}
        closesAt={match.closesAt}
      />
      <View className="flex-row items-center justify-center gap-4">
        <View className="min-w-0 flex-1 items-end">
          <Text numberOfLines={1} className="font-display text-2xl uppercase text-brand">
            {teamName(match.myTeamName, true)}
          </Text>
          <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
            Ton équipe
          </Text>
        </View>
        <View className="items-center gap-1">
          <ScoreBoxes periods={toBoxes(periods)} size="lg" />
          {outcome ? (
            <Text
              className={`font-display-bold text-sm uppercase tracking-widest ${OUTCOME[outcome].className}`}
            >
              {OUTCOME[outcome].label}
            </Text>
          ) : null}
        </View>
        <View className="min-w-0 flex-1 items-start">
          <Text numberOfLines={1} className="font-display text-2xl uppercase text-ink">
            {teamName(match.otherTeamName, false)}
          </Text>
          <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
            Adversaires
          </Text>
        </View>
      </View>
    </View>
  );
}

/** The score for the boxes, the player's side on the left. */
function toBoxes(periods: MatchToRate['score']) {
  return (periods ?? []).map((period) => ({ left: period.mine ?? 0, right: period.other ?? 0 }));
}

/** "Ton équipe 5 – 3 Adversaires". */
function matchLine(match: MatchToRate): string {
  return `${teamName(match.myTeamName, true)} ${scoreLine(match.score ?? [])} ${teamName(match.otherTeamName, false)}`;
}

function RateMatch({
  match,
  categories,
  onBack,
}: {
  match: MatchToRate;
  categories: Category[];
  onBack?: () => void;
}) {
  const router = useRouter();
  const teammates = match.teammates ?? [];
  const [statuses, setStatuses] = useState<TeammateStatus[]>(() =>
    teammates.map((teammate) => (teammate.given ? 'rated' : 'todo')),
  );
  const [current, setCurrentIndex] = useState(() => firstToRate(statuses));
  // Which way the next teammate slides in: from the right going on, from the left going back.
  const [direction, setDirection] = useState<1 | -1>(1);
  const setCurrent = (index: number) => {
    setDirection(index >= current ? 1 : -1);
    setCurrentIndex(index);
  };
  // Two tabs (#45): rating the teammates, then the man of the match.
  const [tab, setTab] = useState<'rate' | 'motm'>('rate');
  const rate = useRatePlayer();
  const [error, setError] = useState<string | null>(null);
  // "Notes de Bob enregistrées", shown while the player moves on to the next one.
  const [saved, setSaved] = useState<string | null>(null);

  const mark = (status: TeammateStatus) =>
    statuses.map((previous, index) => (index === current ? status : previous));

  /** Sends the current teammate's ratings; the new statuses, or null on an error. */
  const save = async (scores: Scores): Promise<TeammateStatus[] | null> => {
    const teammate = teammates[current];
    if (!teammate?.playerId || !match.matchId) return null;
    const message = await rate.mutateAsync({
      matchId: match.matchId,
      playerId: teammate.playerId,
      scores,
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

  /** "Valider ce joueur": saves this teammate only, then the next one. */
  const validate = async (scores: Scores) => {
    const next = await save(scores);
    if (next === null) return;
    setSaved(`Notes de ${teammates[current]?.displayName ?? 'ton coéquipier'} enregistrées`);
    moveOn(next);
  };

  const skip = () => {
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
  const pending = useRef<Scores | null>(null);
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

  // An arrow back and the title, "Changer de match" on the right; the match as a big
  // scoreboard under them, the deadline on its corner; then the two tabs (#45).
  const header = (
    <View className="gap-4">
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <View className="flex-row items-center gap-3">
          {onBack ? <BackButton label="Retour aux matchs" onPress={onBack} /> : null}
          <Header subtitle="Notes anonymes" />
        </View>
        {onBack ? (
          <Button label="Changer de match" variant="secondary" size="sm" onPress={onBack} />
        ) : null}
      </View>
      <Scoreline match={match} />
    </View>
  );

  const ratedCount = statuses.filter((status) => status === 'rated').length;
  const tabs = (
    <SportTabs
      tabs={[
        {
          value: 'rate',
          label: 'Noter les joueurs',
          icon: 'star',
          detail: `${ratedCount}/${teammates.length} notés`,
        },
        {
          value: 'motm',
          label: 'Homme du match',
          icon: 'trophy',
          detail: 'Ton vote',
        },
      ]}
      value={tab}
      onChange={setTab}
    />
  );

  const allDone = !statuses.includes('todo');
  return (
    <Screen insideTabs>
      {header}
      {tabs}
      {tab === 'motm' ? (
        <>
          {match.matchId ? <ManOfTheMatchVote matchId={match.matchId} /> : null}
          <View className="flex-row flex-wrap gap-3">
            <Button
              label="Voir ma carte"
              variant="secondary"
              size="sm"
              onPress={() => router.push('/card')}
            />
            {onBack ? (
              <Button label="Noter un autre match" variant="secondary" size="sm" onPress={onBack} />
            ) : null}
          </View>
        </>
      ) : teammates.length === 0 ? (
        <Panel title="Personne à noter">
          <Text className="font-body text-base text-ink">
            Aucun coéquipier à noter pour ce match.
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <Button label="Voter pour l’homme du match" onPress={() => setTab('motm')} />
          </View>
        </Panel>
      ) : (
        <>
          <ProgressAvatars
            players={teammates.map((teammate) => ({
              id: teammate.playerId ?? '',
              name: teammate.displayName ?? '',
              photoUri: apiUrl(teammate.photoUrl),
            }))}
            statuses={statuses}
            current={current}
            onSelect={go}
            // Apart from the teammate's sheet (#45): validating one teammate never ends the
            // rating, this does, once the player is done with them.
            action={
              <Button
                label="Valider toutes mes notes"
                variant={allDone ? 'primary' : 'secondary'}
                size="sm"
                onPress={finish}
                disabled={rate.isPending}
              />
            }
          />
          <TeammateForm
            // A new teammate starts from their own values, and slides in.
            key={teammates[current]?.playerId}
            teammate={teammates[current]!}
            position={`${current + 1}/${teammates.length}`}
            direction={direction}
            categories={categories}
            sending={rate.isPending}
            error={error}
            saved={saved}
            onSubmit={validate}
            onSkip={skip}
            onPending={(scores) => {
              pending.current = scores;
            }}
            onPrevious={current > 0 ? () => go(current - 1) : undefined}
            onNext={current < teammates.length - 1 ? () => go(current + 1) : undefined}
          />
        </>
      )}
    </Screen>
  );
}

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
  /** "3/9": where this teammate is in the squad. */
  position: string;
  direction: 1 | -1;
  categories: Category[];
  sending: boolean;
  error: string | null;
  /** "Notes de Bob enregistrées", after the teammate before was validated. */
  saved: string | null;
  /** Saves this teammate only. */
  onSubmit: (scores: Scores) => void;
  onSkip: () => void;
  /** This teammate's scores while changed and not saved yet, else null. */
  onPending: (scores: Scores | null) => void;
  /** The teammate before or after, without rating this one; undefined at the ends. */
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const wide = useWideLayout();
  const reduced = useReducedMotion();
  const { colors } = useTheme();
  // Where a finger (or the mouse) went down, to tell a sideways swipe from a tap or a scroll.
  const start = useRef({ x: 0, y: 0 });
  const swipe = {
    // Capture phase, answering false: noted on every touch, the children still get it.
    onStartShouldSetResponderCapture: (event: GestureResponderEvent) => {
      start.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
      return false;
    },
    onMoveShouldSetResponder: (event: GestureResponderEvent) => {
      const dx = event.nativeEvent.pageX - start.current.x;
      const dy = event.nativeEvent.pageY - start.current.y;
      return Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 2;
    },
    onResponderRelease: (event: GestureResponderEvent) => {
      const dx = event.nativeEvent.pageX - start.current.x;
      if (dx < -60) onNext?.();
      else if (dx > 60) onPrevious?.();
    },
  };
  const [initial] = useState<Scores>(() => startingScores(categories, teammate.given));
  const [scores, setScores] = useState<Scores>(initial);
  const changed = categories.some((category) => scores[category.code] !== initial[category.code]);
  useEffect(() => onPending(changed ? scores : null), [changed, scores, onPending]);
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
    if (reduced) return;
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

  const arrow = (direction: 'previous' | 'next', go?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction === 'previous' ? 'Joueur précédent' : 'Joueur suivant'}
      disabled={!go}
      onPress={go}
      hitSlop={8}
      className={`h-10 w-10 items-center justify-center rounded-full border-2 border-line active:border-brand ${
        go ? '' : 'opacity-20'
      }`}
      style={direction === 'previous' ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      <Icon name="chevron-right" size={20} color={colors.ink} />
    </Pressable>
  );

  const average = (
    <View className="items-center rounded-xl bg-highlight px-4 py-1.5">
      <Text className="font-display text-3xl leading-9 text-on-highlight">
        {formatRating(radarAverage(categories, scores))}
      </Text>
      <Text className="font-body-bold text-[10px] uppercase tracking-widest text-on-highlight">
        Moyenne
      </Text>
    </View>
  );
  const radarSize = wide ? 200 : 120;

  // Compact on a wide window (#45): the avatar beside the name, the average on the same line,
  // so the sheet and the whole page hold in one screen.
  const card = (
    // Swipe here, or use the arrows, to go to the teammate before or after (#45).
    <View className={wide ? 'items-center gap-3' : 'gap-4'} {...swipe}>
      <View className="flex-row items-center gap-3 self-stretch">
        {arrow('previous', onPrevious)}
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <Avatar name={name} photoUri={apiUrl(teammate.photoUrl)} size={wide ? 56 : 64} />
          <View className="min-w-0 flex-1">
            <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
              Joueur {position}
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
          {wide ? average : null}
        </View>
        {arrow('next', onNext)}
      </View>
      <View className={wide ? 'items-center' : 'flex-row items-center justify-between gap-4'}>
        <View style={{ width: radarSize }}>
          <RadarChart
            lines={lines}
            showSelf={false}
            selected={-1}
            onSelect={() => {}}
            size={radarSize}
            labels={wide}
            // On a computer the tips can be dragged to rate (#45); the sliders follow.
            onChange={
              wide
                ? (index, value) => {
                    const code = radar[index]?.code;
                    if (code) setScores({ ...scores, [code]: value });
                  }
                : undefined
            }
          />
        </View>
        {wide ? null : average}
      </View>
    </View>
  );

  const form = (
    <View className={wide ? 'justify-center gap-3' : 'gap-4'}>
      <View className={wide ? 'gap-1' : 'gap-1.5'}>
        {categories.map((category) => (
          <RatingSlider
            inline={wide}
            key={category.code}
            code={category.code}
            apiName={category.name}
            inRadar={category.inRadar}
            value={scores[category.code]!}
            onChange={(value) => setScores({ ...scores, [category.code]: value })}
          />
        ))}
      </View>
      {error ? <Notice tone="error" message={error} /> : null}
      {saved && !error ? (
        <View className="flex-row items-center gap-2">
          <Icon name="check" color={colors.success} size={16} strokeWidth={3} />
          <Text className="font-body-semibold text-sm text-success">{saved}</Text>
        </View>
      ) : null}
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button label="Pas assez vu" variant="secondary" onPress={onSkip} disabled={sending} />
        </View>
        <View className="flex-1">
          <Button label="Valider ce joueur" onPress={() => onSubmit(scores)} loading={sending} />
        </View>
      </View>
    </View>
  );

  return (
    <Animated.View style={slide}>
      <View
        className={`rounded-[28px] border border-line bg-surface ${
          wide ? 'flex-row gap-6 px-5 py-4' : 'gap-5 p-5'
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
  );
}
