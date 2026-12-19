import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useTheme, type ColorToken } from '@/shared/theme';
import { Fold, useWideLayout } from '@/shared/ui';

import { AnonymousWaitingNotice, PackCard } from './PackCard';
import { CoachComment } from './CoachComment';
import { RadarBadge } from './RadarBadge';
import { RadarHighlights } from './RadarHighlights';
import { RecordPanel } from './RecordPanel';
import { StatTotals } from './StatTotals';
import { formatRating } from '../model/cardDisplay';
import { cardSkin } from '../model/cardSkin';
import { evolutionText, type CardPeriod } from '../model/cardPeriod';
import { lineTrend } from '../model/radarHighlights';
import type { FollowUp } from '../model/followUp';
import { formatGap, hasSelfView, type RadarLine } from '../model/myCard';
import { profileLines, recordLine, type BestMatch } from '../model/packCard';
import { recordSummary } from '../model/record';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * The body of a card page, shared by "Mon Pack", a match card from the history (US-18) and a
 * player's profile opened from a link (US-61). Since #281: the card that turns over (its back:
 * fair-play, voters, signed ratings or the follow-up, best match), under `top` (the period selector)
 * and the season's stats on one line, which it filters; then two folding sections: the profile (the radar chart, US-48, with the player's
 * own view, US-30, and the chosen branch's details, RG-17) and "Bilan". `bottom` closes the page
 * (the way to the card history). On a wide window (#123, #140) the card stays on the left and the
 * season line, the radar and "Bilan", open, on the right: the whole page without scrolling. The page keeps the selected branch so other views follow it.
 */
export function CardBody({
  card,
  lines,
  period,
  selected,
  onSelect,
  top,
  bottom,
  best,
  followUp,
  action,
  ownCard = true,
  title = 'Mon profil',
  radarTip,
}: {
  card: PlayerCard;
  lines: RadarLine[];
  period: CardPeriod;
  selected: number;
  onSelect: (index: number) => void;
  top: ReactNode;
  bottom?: ReactNode;
  /** "Ton meilleur match" on the back of the card ("Mon Pack" only). */
  best?: BestMatch | null;
  /** "Ton suivi" on the back of the card (US-36, "Mon Pack" only). */
  followUp?: FollowUp | null;
  /** What can be done with the card, right under it: customise it (#300, "Mon Pack" only). */
  action?: ReactNode;
  /** False on someone else's profile: the card speaks of them, not to them. */
  ownCard?: boolean;
  /** The profile section: "Mon profil", or "Son profil" on someone else's (US-61). */
  title?: string;
  /** #371: the tip explaining the radar, right above it ("Mon Pack" only). */
  radarTip?: ReactNode;
}) {
  const [showSelf, setShowSelf] = useState(true);
  const wide = useWideLayout();
  const { colors } = useTheme();
  const selfAvailable = hasSelfView(lines);
  const selfShown = selfAvailable && showSelf;
  const chosen = lines[selected];
  const toggle = selfAvailable ? (
    <SelfToggle shown={showSelf} onToggle={() => setShowSelf(!showSelf)} />
  ) : null;
  const cardFace = (
    <>
      <PackCard card={card} best={best} ownCard={ownCard} followUp={followUp} />
      <AnonymousWaitingNotice card={card} />
      {action}
    </>
  );
  const season = <StatTotals card={card} tone="surface" withMatches />;
  const accent = cardSkin(card.look).accent;
  // #367: the radar in the card's own look, then what it says.
  const radar = (maxRadius?: number) => (
    <>
      {radarTip}
      <RadarBadge
        lines={lines}
        look={card.look}
        selected={selected}
        onSelect={onSelect}
        accent={accent.text}
        maxRadius={maxRadius}
        showSelf={selfShown}
      />
      {toggle ? <View className="items-center">{toggle}</View> : null}
      {chosen ? (
        <CategoryDetails line={chosen} showSelf={selfShown} period={period} accent={accent.text} />
      ) : null}
      <CoachComment card={card} lines={lines} accent={accent.text} />
      <RadarHighlights lines={lines} selected={selected} onSelect={onSelect} accent={accent} />
    </>
  );

  if (wide) {
    return (
      // Two columns (#140), each as tall as its content: the card keeps its own size, capped in
      // width so it does not look huge; the radar panel, open, on the right (no fold: there is room).
      // Behind what is above it on the page: the card's aura may reach that far.
      <View className="flex-row flex-wrap items-start gap-6" style={{ zIndex: -1 }}>
        <View className="min-w-[340px] max-w-[440px] flex-1 gap-4">
          {top}
          {cardFace}
          {bottom}
        </View>
        <View className="min-w-[340px] flex-[1.4] gap-4 rounded-[28px] border border-line bg-surface p-6">
          <View className="border-b border-line pb-4">{season}</View>
          {radar(120)}
          <RecordPanel card={card} />
        </View>
      </View>
    );
  }

  return (
    <>
      {top}
      {season}
      {cardFace}
      <View className="gap-3">
        <Fold title={title} summary={profileLines(lines)}>
          {radar()}
        </Fold>
        <Fold title="Bilan" summary={recordLine(recordSummary(card))}>
          <RecordPanel card={card} bare />
        </Fold>
        {bottom}
      </View>
    </>
  );
}

/** Shows or hides the player's own view on the chart (US-30). */
function SelfToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={shown}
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

/**
 * What tapping a branch or a tile tells (RG-17): exact rating, raters, evolution over 30 days,
 * the player's own rating.
 */
function CategoryDetails({
  line,
  showSelf,
  period,
  accent,
}: {
  line: RadarLine;
  showSelf: boolean;
  period: CardPeriod;
  accent: ColorToken;
}) {
  const { colors } = useTheme();
  const raters = line.raterCount > 1 ? `${line.raterCount} joueurs` : `${line.raterCount} joueur`;
  const trend = lineTrend(line.change);
  return (
    // #289: two lines, the evolution on the right of the raters rather than on a third line.
    // #367: the value large in the card's colour, like the rating on the card.
    <View className="flex-row items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-2.5">
      {line.shown ? (
        <Text className="font-display text-4xl leading-10" style={{ color: colors[accent] }}>
          {formatRating(line.value)}
        </Text>
      ) : null}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-display-bold text-lg uppercase leading-5 text-ink">{line.name}</Text>
        <View className="flex-row flex-wrap gap-x-2">
          <Text className="font-body text-xs text-ink-muted">
            {line.shown ? `Noté par ${raters}` : `Pas encore assez de notes (${line.raterCount}/3)`}
          </Text>
          {line.shown ? (
            // #360: up in green, down in red, each with its arrow; the words say it too.
            <Text
              className={`font-body-semibold text-xs ${
                trend === 'up'
                  ? 'text-success'
                  : trend === 'down'
                    ? 'text-danger'
                    : 'text-ink-muted'
              }`}
            >
              {trend === 'up' ? '▲ ' : trend === 'down' ? '▼ ' : ''}
              {evolutionText(line.change, period)}
            </Text>
          ) : null}
        </View>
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
