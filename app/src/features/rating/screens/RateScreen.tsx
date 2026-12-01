import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import type { components } from '@/shared/api/schema';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Button, Label, Notice, Screen, Title, useWideLayout } from '@/shared/ui';

import { useMatchesToRate, useRatePlayer } from '../api/useMatchesToRate';
import { ProgressAvatars } from '../components/ProgressAvatars';
import { RadarChart } from '../components/RadarChart';
import { RatingSlider } from '../components/RatingSlider';
import { categoryLabel } from '../model/categoryLabel';
import { formatRating } from '../model/cardDisplay';
import type { RadarLine } from '../model/myCard';
import {
  closesIn,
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

/** One open match in the list: the score, the time left, and how many teammates are left. */
function MatchRow({ match, onPress }: { match: MatchToRate; onPress: () => void }) {
  const left = match.leftToRate ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="gap-1 rounded-2xl border border-line bg-surface p-4 active:bg-raised"
    >
      <Text className="font-display-bold text-xl uppercase text-ink">{matchLine(match)}</Text>
      <Text className="font-body text-sm text-ink-muted">
        {match.closesAt ? closesIn(match.closesAt) : ''}
        {' · '}
        {left === 0 ? 'Tout est noté' : `${left} à noter`}
      </Text>
    </Pressable>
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
  const [current, setCurrent] = useState(() => firstToRate(statuses));
  const [finished, setFinished] = useState(false);
  const rate = useRatePlayer();
  const [error, setError] = useState<string | null>(null);

  const moveOn = (next: TeammateStatus[]) => {
    setStatuses(next);
    setError(null);
    const index = nextToRate(next, current);
    if (index === null) setFinished(true);
    else setCurrent(index);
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

  const subtitle = `${matchLine(match)} · Notes anonymes`;
  if (finished || teammates.length === 0) {
    const rated = statuses.filter((status) => status === 'rated').length;
    return (
      <Screen insideTabs>
        <Header subtitle={subtitle} />
        <View className="w-full gap-4">
          <Notice
            tone="success"
            message={
              rated === 0
                ? 'Aucune note envoyée pour ce match.'
                : `Merci ! ${rated} ${rated > 1 ? 'coéquipiers notés' : 'coéquipier noté'}. Tu peux changer tes notes jusqu’à la fermeture.`
            }
          />
          <Button label="Voir ma carte" onPress={() => router.push('/card')} />
          <Button
            label={onBack ? 'Noter un autre match' : 'Revoir mes notes'}
            variant="secondary"
            onPress={() => (onBack ? onBack() : setFinished(false))}
          />
        </View>
      </Screen>
    );
  }

  const isLast = statuses.filter((status) => status === 'todo').length <= 1;
  return (
    <Screen insideTabs>
      <Header subtitle={subtitle} />
      <View className="w-full gap-5">
        <View className="flex-row items-center justify-between">
          <Text className="font-body text-sm text-ink-muted">
            {match.closesAt ? closesIn(match.closesAt) : ''}
          </Text>
          <Text className="font-body-bold text-sm text-ink">
            {current + 1}/{teammates.length}
          </Text>
        </View>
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
          // A new teammate starts from their own values.
          key={teammates[current]?.playerId}
          teammate={teammates[current]!}
          categories={categories}
          isLast={isLast}
          sending={rate.isPending}
          error={error}
          onSubmit={submit}
          onSkip={skip}
        />
        {onBack ? <Button label="Changer de match" variant="secondary" onPress={onBack} /> : null}
      </View>
    </Screen>
  );
}

/** The sheet of one teammate: who, the live mini radar, one slider per category, the buttons. */
function TeammateForm({
  teammate,
  categories,
  isLast,
  sending,
  error,
  onSubmit,
  onSkip,
}: {
  teammate: Teammate;
  categories: Category[];
  isLast: boolean;
  sending: boolean;
  error: string | null;
  onSubmit: (scores: Scores) => void;
  onSkip: () => void;
}) {
  const wide = useWideLayout();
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

  // Who is rated, with the radar drawing itself as the sliders move. On a wide window (#146) it
  // takes the left column, big, and the sliders the right one.
  const who = (
    <View className={wide ? 'items-center gap-4' : 'flex-row items-center gap-4'}>
      <Avatar name={name} photoUri={apiUrl(teammate.photoUrl)} size={wide ? 96 : 56} />
      <View className={wide ? 'items-center gap-0.5' : 'flex-1 gap-0.5'}>
        <Text className="font-display-bold text-2xl uppercase text-ink">{name}</Text>
        {teammate.handle && teammate.handle !== name ? (
          <Text className="font-body text-sm text-ink-muted">{teammate.handle}</Text>
        ) : null}
      </View>
      <View className="items-center">
        <View style={{ width: wide ? 260 : 96 }}>
          <RadarChart
            lines={lines}
            showSelf={false}
            selected={-1}
            onSelect={() => {}}
            size={wide ? 260 : 96}
            labels={wide}
          />
        </View>
        <Text className="font-body text-xs text-ink-muted">
          Moyenne{' '}
          <Text className="font-display-bold text-base text-brand">
            {formatRating(radarAverage(categories, scores))}
          </Text>
        </Text>
      </View>
    </View>
  );

  const form = (
    <View className="gap-5">
      <View className="gap-3">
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
    <View
      className={`gap-5 rounded-[28px] border border-line bg-surface p-5 ${wide ? 'flex-row gap-8 p-8' : ''}`}
    >
      {wide ? (
        <>
          <View className="min-w-0 flex-1 justify-center">{who}</View>
          <View className="min-w-0 flex-1">{form}</View>
        </>
      ) : (
        <>
          {who}
          {form}
        </>
      )}
    </View>
  );
}
