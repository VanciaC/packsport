import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, useWindowDimensions, View } from 'react-native';

import { FirstTip, useMe } from '@/features/account';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Button, Icon, Notice, Segmented, useWideLayout } from '@/shared/ui';

import { useCardComparison } from '../api/useCardComparison';
import { useCardHistory } from '../api/useCardHistory';
import { useCardNews, useMarkCardSeen } from '../api/useCardNews';
import { LockedMatchNotice } from '../components/LockedMatchNotice';
import { NewCardCeremony } from '../components/NewCardCeremony';
import { PackCard } from '../components/PackCard';
import { PauseButton } from '../components/PauseButton';
import { WaitingRatersNotice } from '../components/WaitingRatersNotice';
import { cardSkin } from '../model/cardSkin';
import { usePlayerCard } from '../api/usePlayerCard';
import { CardBody } from '../components/CardBody';
import { formatRating } from '../model/cardDisplay';
import { lockOf } from '../model/cardLock';
import { waitingRatersText } from '../model/cardWaiting';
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
import { radarLines, strongestIndex } from '../model/myCard';
import { followUp } from '../model/followUp';
import { bestMatch } from '../model/packCard';

/** From this window width, the card's column holds the four periods side by side, on one line. */
const ROOMY_WINDOW = 1260;

/**
 * "Ma carte", the first section of "Mon Pack" (#281, after the mock-up; #56): the card that turns
 * over, the season on one line, the period (RG-18, it filters the matches the card counts), "Mon
 * profil" and "Bilan" folded. The back of the card shows the best match of the period, from the
 * same history (US-18). On a wide window (#123), the card next to the radar panel.
 * `onHistoryPeriod` hears the card's period as a history period, so "Historique" opens on it.
 */
export function MyCardSection({
  onHistoryPeriod,
}: {
  onHistoryPeriod?: (period: HistoryPeriod) => void;
}) {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const { width } = useWindowDimensions();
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
  useEffect(() => {
    onHistoryPeriod?.(historyPeriod);
  }, [historyPeriod, onHistoryPeriod]);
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

  if (card.isPending) {
    return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de ta carte" />;
  }
  if (card.isError || !card.data) {
    return <Notice tone="error" message="Ta carte n’a pas pu être chargée. Réessaie plus tard." />;
  }

  // The comparison only adds the dashed outline: if it fails, the card still shows.
  const lines = radarLines(card.data, comparison.data);
  const selected = Math.min(picked ?? strongestIndex(lines), lines.length - 1);
  const range = periodRange(period, card.data.periodStart);
  // RG-04: the latest match the player has not rated in yet is left out, whatever the period.
  const lock = lockOf(card.data.lockedMatch);
  // #342: a match with ratings but too few raters to show them says what it waits for.
  const waiting = waitingRatersText(card.data);
  const periods = (
    <View className="gap-2">
      <Segmented
        options={CARD_PERIODS.map((option) =>
          option.value === 'LAST_MATCH' ? { ...option, dot: hasNews(news.data) } : option,
        )}
        value={period}
        onChange={setPeriod}
        label="Période"
        // "Dernier match" whole: at its own width when the card's column has the room, else on
        // two lines in equal parts.
        fit={width >= ROOMY_WINDOW ? 'content' : 'equal'}
      />
      {range ? <PeriodDates range={range} /> : null}
      {lock ? <LockedMatchNotice lock={lock} /> : null}
      {waiting ? <WaitingRatersNotice text={waiting} /> : null}
    </View>
  );
  // One match is its own best: the back only names a best match over several.
  const best = isOneMatch(period) ? null : bestMatch(history.data?.matches ?? [], card.data.sex);
  // US-36: what went up, what to work on, the stats that stand out; one match keeps its signers.
  const tracking = followUp(card.data, period);
  const matchDate = card.data.periodStart;
  // #304: the reveal follows the look the player picked (#300).
  const skin = cardSkin(card.data.look);
  // The ceremony of a new match card (#188), once the "Dernier match" card is loaded.
  const ceremony =
    card.data.period === 'LAST_MATCH' ? (
      <NewCardCeremony
        skin={skin}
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
        <PackCard card={card.data} best={best} followUp={tracking} />
      </NewCardCeremony>
    ) : null;
  return (
    <>
      {ceremony}
      <CardBody
        card={card.data}
        lines={lines}
        period={period}
        selected={selected}
        onSelect={setSelected}
        top={periods}
        best={best}
        followUp={tracking}
        // #371: the first time, what the radar says, once the card's tip is closed.
        radarTip={<FirstTip tip="RADAR" point="down" after="CARD" />}
        action={
          <>
            {/* #371: the first time, what makes the card change. */}
            <FirstTip tip="CARD" />
            {/* On a wide window, customising is in the page's header (PackScreen). */}
            <View className="flex-row items-center justify-center gap-3">
              {wide ? null : (
                <Button
                  label="Personnaliser ma carte"
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push('/card-look')}
                />
              )}
              <PauseButton />
            </View>
          </>
        }
      />
    </>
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
