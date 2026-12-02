import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { components } from '@/shared/api/schema';
import { useWideLayout } from '@/shared/ui';

import { BigCard } from './BigCard';
import { IdentityCard } from './IdentityCard';
import { RadarChart } from './RadarChart';
import { RecordPanel } from './RecordPanel';
import { SignedRatingsPanel } from './SignedRatingsPanel';
import { formatRating } from '../model/cardDisplay';
import { evolutionText, type CardPeriod } from '../model/cardPeriod';
import { formatGap, hasSelfView, type RadarLine } from '../model/myCard';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * The body of a card page, shared by "Ma carte" and a match card from the history (US-18): the
 * identity block, the radar chart (US-48) with the player's own view on top (US-30), one tile per
 * category, the details of the chosen one, the record, and on a one-match card the signed ratings
 * (US-58), and a player's profile opened from a link (US-61). On a wide window, the desktop mock-up
 * (#123): the big yellow card next to the radar. `top` goes above the card (the period selector,
 * or the match's score), and the page keeps the selected branch so other views can follow it.
 */
export function CardBody({
  card,
  lines,
  period,
  selected,
  onSelect,
  top,
  title = 'Mon profil',
}: {
  card: PlayerCard;
  lines: RadarLine[];
  period: CardPeriod;
  selected: number;
  onSelect: (index: number) => void;
  top: ReactNode;
  /** Above the radar on a phone: "Mon profil", or "Son profil" on someone else's (US-61). */
  title?: string;
}) {
  const [showSelf, setShowSelf] = useState(true);
  const wide = useWideLayout();
  const selfAvailable = hasSelfView(lines);
  const selfShown = selfAvailable && showSelf;
  const chosen = lines[selected];
  const toggle = selfAvailable ? (
    <SelfToggle shown={showSelf} onToggle={() => setShowSelf(!showSelf)} />
  ) : null;

  if (wide) {
    return (
      // Two columns (#140), each as tall as its content: the card keeps its own size instead of
      // stretching to the radar's height, and is capped in width so it does not look huge. What
      // goes on top, the card and the signed ratings on the left; the radar panel on the right.
      // The card's tiles give the values, so the panel has no bars (#142).
      <View className="flex-row flex-wrap items-start gap-6">
        <View className="min-w-[340px] max-w-[440px] flex-1 gap-4">
          {top}
          <BigCard card={card} selected={selected} onSelect={onSelect} />
          <SignedRatingsPanel card={card} />
        </View>
        <View className="min-w-[340px] flex-[1.4] items-center gap-4 rounded-[28px] border border-line bg-surface p-6">
          <RadarChart
            lines={lines}
            showSelf={selfShown}
            selected={selected}
            onSelect={onSelect}
            size={280}
          />
          {toggle}
          {chosen ? (
            <View className="w-full">
              <CategoryDetails line={chosen} showSelf={selfShown} period={period} />
            </View>
          ) : null}
          <View className="w-full">
            <RecordPanel card={card} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <>
      <IdentityCard card={card} selected={selected} onSelect={onSelect} />
      {top}

      <View className="flex-row items-center justify-between">
        <Text accessibilityRole="header" className="font-display-bold text-xl uppercase text-ink">
          {title}
        </Text>
        {toggle}
      </View>

      <RadarChart lines={lines} showSelf={selfShown} selected={selected} onSelect={onSelect} />

      <View className="flex-row gap-1.5">
        {lines.map((line, index) => (
          <CategoryTile
            key={line.code}
            line={line}
            active={index === selected}
            onPress={() => onSelect(index)}
          />
        ))}
      </View>

      {chosen ? <CategoryDetails line={chosen} showSelf={selfShown} period={period} /> : null}
      <RecordPanel card={card} />
      <SignedRatingsPanel card={card} />
    </>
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
