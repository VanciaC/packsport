import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Icon, Logo, Notice, Screen, Segmented, Title, useWideLayout } from '@/shared/ui';

import { useCardComparison } from '../api/useCardComparison';
import { useCardNews, useMarkCardSeen } from '../api/useCardNews';
import { LockedMatchNotice } from '../components/LockedMatchNotice';
import { NewCardCeremony } from '../components/NewCardCeremony';
import { usePlayerCard } from '../api/usePlayerCard';
import { BigCard } from '../components/BigCard';
import { IdentityCard } from '../components/IdentityCard';
import { RadarChart } from '../components/RadarChart';
import { RecordPanel } from '../components/RecordPanel';
import { formatRating } from '../model/cardDisplay';
import { lockOf } from '../model/cardLock';
import { hasNews } from '../model/cardNews';
import {
  CARD_PERIODS,
  cardBasis,
  DEFAULT_PERIOD,
  evolutionText,
  periodRange,
  shortDate,
  type CardPeriod,
} from '../model/cardPeriod';
import {
  formatGap,
  hasSelfView,
  radarLines,
  strongestIndex,
  type RadarLine,
} from '../model/myCard';

/**
 * "Ma carte", after the mock-ups: the identity block, the radar chart (US-48) with the player's
 * own view on top (US-30), one tile per category, and the details of the chosen one. On a wide
 * window, the desktop mock-up (#123): the big yellow card next to the radar and its bars.
 * The period (RG-18) filters the matches the card counts; a branch's details give its
 * evolution over 30 days (RG-17).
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
  const sport = useSport(DEFAULT_SPORT);
  // Null until the player picks a branch: the strongest one is selected meanwhile (#142).
  const [picked, setSelected] = useState<number | null>(null);
  const [showSelf, setShowSelf] = useState(true);
  const wide = useWideLayout();
  const avatar = <MyAvatarLink />;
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

  // On a wide window the sidebar shows the logo and the sport.
  const header = wide ? (
    <View className="flex-row items-center justify-between">
      <Title
        subtitle={
          card.data
            ? cardBasis(card.data.matchesRated ?? 0, period, card.data.periodStart)
            : undefined
        }
      >
        Ma carte
      </Title>
      {avatar}
    </View>
  ) : (
    <View className="flex-row items-center justify-between">
      <Logo />
      <View className="flex-row items-center gap-2">
        {sport.data?.name ? (
          <Text className="font-body text-xs text-ink-muted">{sport.data.name}</Text>
        ) : null}
        {avatar}
      </View>
    </View>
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
  const selfAvailable = hasSelfView(lines);
  const selected = Math.min(picked ?? strongestIndex(lines), lines.length - 1);
  const chosen = lines[selected];
  const selfShown = selfAvailable && showSelf;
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
  const toggle = selfAvailable ? (
    <SelfToggle shown={showSelf} onToggle={() => setShowSelf(!showSelf)} />
  ) : null;

  if (wide) {
    return (
      <Screen insideTabs>
        {header}
        {ceremony}
        {/* Two columns of the same width (#140): the period selector and the card, then the
            radar panel. The card's tiles give the values, so the panel has no bars (#142) and
            both columns are about the same height without stretching the card. */}
        <View className="flex-row flex-wrap items-stretch gap-6">
          <View className="min-w-[340px] flex-1 gap-4">
            {periods}
            <BigCard card={card.data} selected={selected} onSelect={setSelected} />
          </View>
          <View className="min-w-[340px] flex-1 items-center justify-center gap-4 rounded-[28px] border border-line bg-surface p-6">
            <RadarChart
              lines={lines}
              showSelf={selfShown}
              selected={selected}
              onSelect={setSelected}
              size={280}
            />
            {toggle}
            {chosen ? (
              <View className="w-full">
                <CategoryDetails line={chosen} showSelf={selfShown} period={period} />
              </View>
            ) : null}
            <View className="w-full">
              <RecordPanel card={card.data} />
            </View>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen insideTabs>
      {header}
      {ceremony}
      <IdentityCard card={card.data} selected={selected} onSelect={setSelected} />
      {periods}

      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-display-bold text-xl uppercase text-ink">
          Mon profil
        </Text>
        {toggle}
      </View>

      <RadarChart lines={lines} showSelf={selfShown} selected={selected} onSelect={setSelected} />

      <View className="flex-row gap-1.5">
        {lines.map((line, index) => (
          <CategoryTile
            key={line.code}
            line={line}
            active={index === selected}
            onPress={() => setSelected(index)}
          />
        ))}
      </View>

      {chosen ? <CategoryDetails line={chosen} showSelf={selfShown} period={period} /> : null}
      <RecordPanel card={card.data} />
    </Screen>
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

/** Shows or hides the player's own view on the chart (US-30). */
function SelfToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: shown }}
      onPress={onToggle}
      className={`min-h-11 justify-center rounded-full border border-self px-4 ${
        shown ? 'bg-self' : 'bg-transparent'
      }`}
    >
      <Text className={`font-body-semibold text-sm ${shown ? 'text-canvas' : 'text-self'}`}>
        {shown ? 'Masquer mon ressenti' : 'Afficher mon ressenti'}
      </Text>
    </Pressable>
  );
}

function CategoryTile({
  line,
  active,
  onPress,
}: {
  line: RadarLine;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${line.name} : ${line.shown ? `${formatRating(line.value)} sur 10` : 'pas encore assez de notes'}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={`h-14 flex-1 items-center justify-center gap-0.5 rounded-xl border-[1.5px] ${
        active ? 'border-brand bg-raised' : 'border-line bg-surface'
      }`}
    >
      <Text className="font-body-bold text-[10px] tracking-wide text-ink-muted">{line.short}</Text>
      <Text className={`font-display-bold text-xl ${line.shown ? 'text-ink' : 'text-ink-muted'}`}>
        {formatRating(line.value)}
      </Text>
    </Pressable>
  );
}

/**
 * What tapping a branch or a tile tells (RG-17): exact rating, raters, evolution over 30 days,
 * the player's own rating.
 */
function CategoryDetails({
  line,
  showSelf,
  period,
}: {
  line: RadarLine;
  showSelf: boolean;
  period: CardPeriod;
}) {
  const raters = line.raterCount > 1 ? `${line.raterCount} joueurs` : `${line.raterCount} joueur`;
  return (
    <View className="flex-row items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
      <View className="flex-1">
        <Text className="font-body-bold text-sm text-ink">
          {line.name}
          {line.shown ? ` · ${formatRating(line.value)}` : ''}
        </Text>
        <Text className="font-body text-xs text-ink-muted">
          {line.shown ? `Noté par ${raters}` : `Pas encore assez de notes (${line.raterCount}/3)`}
        </Text>
        {line.shown ? (
          <Text className="font-body text-xs text-ink-muted">
            {evolutionText(line.change, period)}
          </Text>
        ) : null}
      </View>
      {showSelf && line.selfValue !== null ? (
        <View className="items-end">
          <Text className="font-body text-xs text-ink-muted">
            Toi <Text className="font-body-bold text-self">{formatRating(line.selfValue)}</Text>
          </Text>
          {line.gapRating !== null ? (
            <Text className="font-body text-xs text-ink-muted">
              Écart {formatGap(line.gapRating)}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
