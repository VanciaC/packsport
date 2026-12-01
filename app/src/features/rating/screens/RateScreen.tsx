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
  Button,
  Icon,
  Label,
  NATIVE_DRIVER,
  Notice,
  Panel,
  Screen,
  SportTabs,
  Title,
  useReducedMotion,
  useWideLayout,
} from '@/shared/ui';

import { useMatchesToRate, useRatePlayer } from '../api/useMatchesToRate';
import { DeadlineBlock } from '../components/DeadlineBlock';
import { ManOfTheMatchVote } from '../components/ManOfTheMatchVote';
import { ProgressAvatars } from '../components/ProgressAvatars';
import { RadarChart } from '../components/RadarChart';
import { RatingSlider } from '../components/RatingSlider';
import { categoryLabel } from '../model/categoryLabel';
import { formatRating } from '../model/cardDisplay';
import type { RadarLine } from '../model/myCard';
import {
  firstToRate,
  nextToRate,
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
        <View className="w-full gap-3">
          <Label>Choisis un match</Label>
          {/* On a wide window, the matches as a grid of the page's two columns (#146). */}
          <View className="flex-row flex-wrap gap-3">
            {list.map((match) => (
              <View key={match.matchId} className="min-w-[300px] flex-1 basis-[45%]">
                <MatchRow match={match} onPress={() => setChosenId(match.matchId ?? null)} />
              </View>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

function Header({ subtitle }: { subtitle?: string }) {
  return <Title subtitle={subtitle}>Note tes potes</Title>;
}

/** One open match in the list, as a scoreboard: the score, the clock, who is left to rate. */
function MatchRow({ match, onPress }: { match: MatchToRate; onPress: () => void }) {
  const { colors } = useTheme();
  const left = match.leftToRate ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${matchLine(match)}, ${left === 0 ? 'tout est noté' : `${left} à noter`}`}
      onPress={onPress}
      className="gap-3 rounded-2xl border border-line bg-surface p-4 active:border-brand active:bg-raised"
    >
      <Text className="font-display-bold text-2xl uppercase text-ink">{matchLine(match)}</Text>
      <View className="flex-row flex-wrap items-center gap-3">
        {match.closesAt ? <DeadlineBlock closesAt={match.closesAt} compact /> : null}
        <Text className="flex-1 font-display-bold text-lg uppercase text-brand">
          {left === 0 ? 'Tout est noté' : `${left} à noter`}
        </Text>
        <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
      </View>
    </Pressable>
  );
}

/**
 * The match as a scoreboard (#45): the player's team first, in yellow, the score big in boxes
 * in the middle, like the board of the match's page.
 */
function Scoreline({ match }: { match: MatchToRate }) {
  const periods = match.score ?? [];
  return (
    <View className="flex-row items-center justify-center gap-4 rounded-[24px] border-2 border-brand bg-surface px-5 py-3">
      <View className="min-w-0 flex-1 items-end">
        <Text numberOfLines={1} className="font-display text-2xl uppercase text-brand">
          {teamName(match.myTeamName, true)}
        </Text>
        <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
          Ton équipe
        </Text>
      </View>
      {periods.map((period, index) => (
        <View key={index} className="flex-row items-center gap-2">
          <Text className="min-w-14 rounded-lg bg-raised px-3 text-center font-display text-5xl leading-[56px] text-ink">
            {period.mine ?? 0}
          </Text>
          <Text className="font-display text-3xl text-ink-muted">–</Text>
          <Text className="min-w-14 rounded-lg bg-raised px-3 text-center font-display text-5xl leading-[56px] text-ink">
            {period.other ?? 0}
          </Text>
        </View>
      ))}
      <View className="min-w-0 flex-1 items-start">
        <Text numberOfLines={1} className="font-display text-2xl uppercase text-ink">
          {teamName(match.otherTeamName, false)}
        </Text>
        <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
          Adversaires
        </Text>
      </View>
    </View>
  );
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
  const [finished, setFinished] = useState(false);
  // Two tabs (#45): rating the teammates, then the man of the match.
  const [tab, setTab] = useState<'rate' | 'motm'>('rate');
  const rate = useRatePlayer();
  const [error, setError] = useState<string | null>(null);

  const moveOn = (next: TeammateStatus[]) => {
    setStatuses(next);
    setError(null);
    const index = nextToRate(next, current);
    if (index === null) {
      setFinished(true);
      // Everyone rated: on to the man of the match.
      setTab('motm');
    } else setCurrent(index);
  };

  const submit = async (scores: Scores) => {
    const teammate = teammates[current];
    if (!teammate?.playerId || !match.matchId) return;
    const message = await rate.mutateAsync({
      matchId: match.matchId,
      playerId: teammate.playerId,
      scores,
    });
    if (message !== null) {
      setError(message);
      return;
    }
    moveOn(statuses.map((status, index) => (index === current ? 'rated' : status)));
  };

  const skip = () =>
    moveOn(statuses.map((status, index) => (index === current ? 'skipped' : status)));

  // The title, then the clock and "Changer de match" alike on the right; the match as a big
  // scoreboard under them; then the two tabs (#45).
  const header = (
    <View className="gap-4">
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Header subtitle="Notes anonymes" />
        <View className="flex-row flex-wrap items-center gap-2">
          {match.closesAt ? <DeadlineBlock closesAt={match.closesAt} compact /> : null}
          {onBack ? (
            <Button label="Changer de match" variant="secondary" size="sm" onPress={onBack} />
          ) : null}
        </View>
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

  const rated = statuses.filter((status) => status === 'rated').length;
  const isLast = statuses.filter((status) => status === 'todo').length <= 1;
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
      ) : finished || teammates.length === 0 ? (
        <Panel title={rated === 0 ? 'Rien d’envoyé' : 'Match noté !'}>
          <Text className="font-body text-base text-ink">
            {rated === 0
              ? 'Aucune note envoyée pour ce match.'
              : `Merci ! ${rated} ${rated > 1 ? 'coéquipiers notés' : 'coéquipier noté'}. Tu peux changer tes notes jusqu’à la fermeture.`}
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <Button label="Voter pour l’homme du match" onPress={() => setTab('motm')} />
            <Button
              label="Revoir mes notes"
              variant="secondary"
              onPress={() => setFinished(false)}
            />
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
            onSelect={(index) => {
              setError(null);
              setCurrent(index);
            }}
          />
          <TeammateForm
            // A new teammate starts from their own values, and slides in.
            key={teammates[current]?.playerId}
            teammate={teammates[current]!}
            position={`${current + 1}/${teammates.length}`}
            direction={direction}
            categories={categories}
            isLast={isLast}
            sending={rate.isPending}
            error={error}
            onSubmit={submit}
            onSkip={skip}
            onPrevious={current > 0 ? () => setCurrent(current - 1) : undefined}
            onNext={current < teammates.length - 1 ? () => setCurrent(current + 1) : undefined}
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
  isLast,
  sending,
  error,
  onSubmit,
  onSkip,
  onPrevious,
  onNext,
}: {
  teammate: Teammate;
  /** "3/9": where this teammate is in the squad. */
  position: string;
  direction: 1 | -1;
  categories: Category[];
  isLast: boolean;
  sending: boolean;
  error: string | null;
  onSubmit: (scores: Scores) => void;
  onSkip: () => void;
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
  const [scores, setScores] = useState<Scores>(() => startingScores(categories, teammate.given));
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

  const card = (
    // Swipe here, or use the arrows, to go to the teammate before or after (#45).
    <View className={wide ? 'items-center gap-4' : 'gap-4'} {...swipe}>
      <View className="flex-row items-center gap-3">
        {arrow('previous', onPrevious)}
        <View className={wide ? 'flex-1 items-center gap-2' : 'flex-1 flex-row items-center gap-4'}>
          <Avatar name={name} photoUri={apiUrl(teammate.photoUrl)} size={wide ? 80 : 64} />
          <View className={wide ? 'items-center' : 'flex-1'}>
            <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
              Joueur {position}
            </Text>
            <Text
              numberOfLines={1}
              className={`font-display uppercase text-ink ${wide ? 'text-4xl' : 'text-3xl'}`}
            >
              {name}
            </Text>
            {teammate.handle && teammate.handle !== name ? (
              <Text className="font-body text-sm text-ink-muted">{teammate.handle}</Text>
            ) : null}
          </View>
        </View>
        {arrow('next', onNext)}
      </View>
      <View className={wide ? 'items-center gap-3' : 'flex-row items-center justify-between gap-4'}>
        <View style={{ width: wide ? 220 : 120 }}>
          <RadarChart
            lines={lines}
            showSelf={false}
            selected={-1}
            onSelect={() => {}}
            size={wide ? 220 : 120}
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
        <View className="items-center rounded-xl bg-highlight px-5 py-2">
          <Text className="font-display text-4xl leading-10 text-on-highlight">
            {formatRating(radarAverage(categories, scores))}
          </Text>
          <Text className="font-body-bold text-[10px] uppercase tracking-widest text-on-highlight">
            Moyenne
          </Text>
        </View>
      </View>
    </View>
  );

  const form = (
    <View className="gap-4">
      <View className="gap-1.5">
        {categories.map((category) => (
          <RatingSlider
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
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button label="Pas assez vu" variant="secondary" onPress={onSkip} disabled={sending} />
        </View>
        <View className="flex-1">
          <Button
            label={isLast ? 'Valider mes notes' : 'Joueur suivant'}
            onPress={() => onSubmit(scores)}
            loading={sending}
          />
        </View>
      </View>
    </View>
  );

  return (
    <Animated.View style={slide}>
      <View
        className={`rounded-[28px] border border-line bg-surface ${
          wide ? 'flex-row gap-8 p-5' : 'gap-5 p-5'
        }`}
      >
        {wide ? (
          <>
            <View className="min-w-0 flex-1 justify-center">{card}</View>
            <View className="min-w-0 flex-[1.3]">{form}</View>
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
