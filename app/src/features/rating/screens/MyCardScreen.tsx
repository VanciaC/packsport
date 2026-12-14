import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { BadgesLink } from '@/features/badge';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Icon, Notice, PageHeader, Screen, Segmented, Title } from '@/shared/ui';

import { useCardComparison } from '../api/useCardComparison';
import { useCardHistory } from '../api/useCardHistory';
import { useCardNews, useMarkCardSeen } from '../api/useCardNews';
import { LockedMatchNotice } from '../components/LockedMatchNotice';
import { NewCardCeremony } from '../components/NewCardCeremony';
import { usePlayerCard } from '../api/usePlayerCard';
import { BigCard } from '../components/BigCard';
import { CardBody } from '../components/CardBody';
import { formatRating } from '../model/cardDisplay';
import { lockOf } from '../model/cardLock';
import { hasNews } from '../model/cardNews';
import {
  CARD_PERIODS,
  DEFAULT_PERIOD,
  isOneMatch,
  periodRange,
  shortDate,
  type CardPeriod,
  type HistoryPeriod,
} from '../model/cardPeriod';
import { historyCount } from '../model/cardHistory';
import { radarLines, strongestIndex } from '../model/myCard';
import { followUp } from '../model/followUp';
import { bestMatch } from '../model/packCard';

/**
 * "Mon Pack" (#281, after the mock-up): the card that turns over, the season on one line, the
 * period (RG-18, it filters the matches the card counts), "Mon profil" and "Bilan" folded, and
 * the way to the card history. The back of the card shows the best match of the period, from
 * the same history (US-18). On a wide window (#123), the card next to the radar panel.
 */
export function MyCardScreen() {
  const { colors } = useTheme();
  const me = useMe();
  // Null until the player picks a period: a new match card opens on "Dernier match" (#188).
  const [pickedPeriod, setPeriod] = useState<CardPeriod | null>(null);
  const news = useCardNews(DEFAULT_SPORT);
  const newMatchCard = news.data?.newMatchCard ?? false;
  const newRatings = news.data?.newRatings ?? 0;
  const period = pickedPeriod ?? (newMatchCard ? 'LAST_MATCH' : DEFAULT_PERIOD);
  const card = usePlayerCard(me.data?.playerId, DEFAULT_SPORT, period);
  const comparison = useCardComparison(DEFAULT_SPORT);
  // US-18: the history over the same period; one match leads to every match.
  const historyPeriod: HistoryPeriod = isOneMatch(period) ? 'ALL_TIME' : period;
  const history = useCardHistory(DEFAULT_SPORT, historyPeriod);
  // Null until the player picks a branch: the strongest one is selected meanwhile (#142).
  const [picked, setSelected] = useState<number | null>(null);
  // US-59 (#188): looking at the card clears what reached it since the last look.
  const markSeen = useMarkCardSeen(DEFAULT_SPORT);
  // The ceremony stays open after the reveal (the news is gone by then) until "Voir ma carte".
  const [ceremonyRevealed, setCeremonyRevealed] = useState(false);
  const [ceremonyClosed, setCeremonyClosed] = useState(false);

  // New ratings on the same match card: looking at "Dernier match" is enough to clear them.
  const { mutate: clearNews } = markSeen;
  useEffect(() => {
    if (period === 'LAST_MATCH' && newRatings > 0 && !newMatchCard) clearNews();
  }, [period, newRatings, newMatchCard, clearNews]);

  // The page's name, as on every tab; no subtitle since #281: the card and the period say it.
  const header = (
    <PageHeader action={<MyAvatarLink />}>
      <Title>Mon Pack</Title>
    </PageHeader>
  );

  if (card.isPending) {
    return (
      <Screen insideTabs>
        {header}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de ta carte" />
      </Screen>
    );
  }
  if (card.isError || !card.data) {
    return (
      <Screen insideTabs>
        {header}
        <Notice tone="error" message="Ta carte n’a pas pu être chargée. Réessaie plus tard." />
      </Screen>
    );
  }

  // The comparison only adds the dashed outline: if it fails, the card still shows.
  const lines = radarLines(card.data, comparison.data);
  const selected = Math.min(picked ?? strongestIndex(lines), lines.length - 1);
  const range = periodRange(period, card.data.periodStart);
  // RG-04: the latest match the player has not rated in yet is left out, whatever the period.
  const lock = lockOf(card.data.lockedMatch);
  const periods = (
    <View className="gap-2">
      <Segmented
        options={CARD_PERIODS.map((option) =>
          option.value === 'LAST_MATCH' ? { ...option, dot: hasNews(news.data) } : option,
        )}
        value={period}
        onChange={setPeriod}
        label="Période"
      />
      {range ? <PeriodDates range={range} /> : null}
      {lock ? <LockedMatchNotice lock={lock} /> : null}
    </View>
  );
  // #56: my badges, right under the history of my cards.
  const historyLink = history.data ? (
    <View className="gap-3">
      <HistoryLink count={history.data.matches?.length ?? 0} period={historyPeriod} />
      <BadgesLink />
    </View>
  ) : null;
  // One match is its own best: the back only names a best match over several.
  const best = isOneMatch(period) ? null : bestMatch(history.data?.matches ?? [], card.data.sex);
  // US-36: what went up, what to work on, the stats that stand out; one match keeps its signers.
  const tracking = followUp(card.data, period);
  const matchDate = card.data.periodStart;
  // The ceremony of a new match card (#188), once the "Dernier match" card is loaded.
  const ceremony =
    card.data.period === 'LAST_MATCH' ? (
      <NewCardCeremony
        visible={!ceremonyClosed && (newMatchCard || ceremonyRevealed)}
        subtitle={matchDate ? `Ton match du ${shortDate(matchDate)}` : undefined}
        rating={card.data.overall == null ? null : formatRating(card.data.overall)}
        onReveal={() => {
          setCeremonyRevealed(true);
          // Stay on "Dernier match" once the news is gone.
          setPeriod('LAST_MATCH');
          markSeen.mutate();
        }}
        onClose={() => setCeremonyClosed(true)}
      >
        <BigCard card={card.data} selected={selected} onSelect={setSelected} />
      </NewCardCeremony>
    ) : null;
  return (
    <Screen insideTabs>
      {header}
      {ceremony}
      <CardBody
        card={card.data}
        lines={lines}
        period={period}
        selected={selected}
        onSelect={setSelected}
        top={periods}
        bottom={historyLink}
        best={best}
        followUp={tracking}
      />
    </Screen>
  );
}

/**
 * The way to the card history (US-18), a row like the others of the app: an icon, "Historique
 * des cartes" and how many matches the period counts, a chevron. Opens it on the same period.
 */
function HistoryLink({ count, period }: { count: number; period: HistoryPeriod }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Historique des cartes, ${historyCount(count, period)}`}
      onPress={() => router.navigate({ pathname: '/card-history', params: { period } })}
      className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-3 active:border-brand active:bg-raised"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-raised">
        <Icon name="card" color={colors.brand} size={22} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-display-bold text-base uppercase text-ink">
          Historique des cartes
        </Text>
        <Text numberOfLines={1} className="font-body text-sm text-ink-muted">
          {historyCount(count, period)}
        </Text>
      </View>
      <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
    </Pressable>
  );
}

/**
 * The dates the chosen period covers, under the selector (#140): "1 sept. 2026 → 31 août 2027"
 * for the season, so its bounds are seen rather than guessed.
 */
function PeriodDates({ range }: { range: NonNullable<ReturnType<typeof periodRange>> }) {
  const { colors } = useTheme();
  const text = 'on' in range ? range.on : `${range.from} → ${range.to}`;
  const spoken = 'on' in range ? `Le ${range.on}` : `Du ${range.from} au ${range.to}`;
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      className="flex-row items-center justify-center gap-2 self-center rounded-full bg-raised px-3 py-1.5"
    >
      <Icon name="calendar" color={colors['ink-muted']} size={16} />
      <Text className="font-body-semibold text-sm text-ink">{text}</Text>
    </View>
  );
}
