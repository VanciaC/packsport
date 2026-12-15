import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { asBadgeTier, TierTitle, type BadgeTier } from '@/features/badge';
import { positionLabel } from '@/features/sport';
import type { components } from '@/shared/api/schema';
import { apiUrl } from '@/shared/config';
import { useTheme, type ColorToken } from '@/shared/theme';
import { Avatar, FlipCard, Icon, Notice, type IconName, zoomFrom } from '@/shared/ui';

import { CardBackground } from './CardBackground';
import { CardSkinContext, cardFrame, InnerFrame, useAccent, useCardSkin } from './CardFrame';
import { cardSkin } from '../model/cardSkin';
import { cardAtout, footLabel, formatRating, gaugeRatio } from '../model/cardDisplay';
import { DEFAULT_PERIOD, isOneMatch } from '../model/cardPeriod';
import { radarLines } from '../model/myCard';
import {
  anonymousLine,
  bestIndexes,
  overallTrend,
  type BestMatch,
  type Trend,
} from '../model/packCard';
import type { FollowUp, Remark } from '../model/followUp';
import { signedRatingTitle, signedScoreRows } from '../model/signedRatings';

type PlayerCard = components['schemas']['PlayerCardResponse'];
type SignedRating = components['schemas']['SignedRatingResponse'];

/** The slant of the yellow blocks, like the app's buttons and the numbers on a jersey. */
const SLANT = '-8deg';
const UNSLANT = '8deg';

/**
 * The signers' scrollbar on the web: a 4 px rounded line without arrows, in room kept for it so
 * the rows never shift. Firefox, which cannot style it that far, gets its own thin one.
 */
const FINE_SCROLLBAR =
  '[scrollbar-gutter:stable] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line supports-[not_selector(::-webkit-scrollbar)]:[scrollbar-width:thin]';

/**
 * The player card of "Mon Pack" (#281), a trading card that turns over. The front: the overall
 * rating in a square slanted yellow block with its gauge and trend, the position and strong foot,
 * the photo, the name, the "atout" (US-56) as a signature between two gold lines, and the six ratings once, the best
 * one starred. A tap anywhere, or a swipe left or right, turns it over. The back, without a title:
 * fair-play, voters, matches rated, the signed ratings (US-58) on one match, or on "Mon Pack"
 * over a period the follow-up with tips (US-36), and the best match. On the web, Escape or a click beside the card turns it back, like closing a dialog.
 *
 * Also the card of a match from the history and of a player's profile (US-61), without the best
 * match. The new-card ceremony (#304) reveals this same card, drawn from the same skin.
 */
export function PackCard({
  card,
  best,
  ownCard = true,
  followUp,
}: {
  card: PlayerCard;
  /** "Ton meilleur match" on the back; left out on someone else's card or one match. */
  best?: BestMatch | null;
  /** "Mon suivi" on the back (US-36): only on the player's own card. */
  followUp?: FollowUp | null;
  /** "Ton meilleur match" or a third person's words. */
  ownCard?: boolean;
}) {
  const [flipped, setFlipped] = useState(false);
  // #300: the look its player picked, for whoever opens the card.
  const skin = cardSkin(card.look);
  const frame = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || !flipped) return;
    // react-native-web renders a View as a DOM element.
    const node = frame.current as unknown as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFlipped(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (node && !node.contains(event.target as Node)) setFlipped(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [flipped]);

  return (
    <CardSkinContext.Provider value={skin}>
      <View ref={frame}>
        <FlipCard
          flipped={flipped}
          onFlip={setFlipped}
          front={<Front card={card} onFlip={() => setFlipped(true)} />}
          back={
            <Back
              card={card}
              best={best}
              ownCard={ownCard}
              followUp={followUp}
              onFlip={() => setFlipped(false)}
            />
          }
        />
      </View>
    </CardSkinContext.Provider>
  );
}

/**
 * When the match's only anonymous rating waits for another one (RG-05): the player is told why
 * it does not count yet. Under the card, since it is no signer's.
 */
export function AnonymousWaitingNotice({ card }: { card: PlayerCard }) {
  if (!card.anonymousWaiting) return null;
  return (
    <Notice
      tone="info"
      message="Une note anonyme attend une deuxième note anonyme avant de compter : à côté des notes signées, elle serait reconnaissable."
    />
  );
}

/**
 * Both faces: a raised frame, its edge in the card's yellow, a fine frame inside like a printed
 * card, and a shadow under it. The whole face turns the card over; the hint at its foot is the
 * button screen readers find, so they still read the face line by line.
 */
function Face({
  onFlip,
  hint,
  children,
}: {
  onFlip: () => void;
  hint: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const skin = useCardSkin();
  const frame = cardFrame(skin, colors);
  return (
    <Pressable
      accessible={false}
      onPress={onFlip}
      className={`flex-1 gap-5 px-6 pb-4 pt-7 ${frame.className}`}
      style={frame.style}
    >
      <CardBackground look={skin.background} radius={skin.frame.radius - 4} />
      <InnerFrame skin={skin} />
      {children}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={hint}
        onPress={onFlip}
        className="min-h-9 flex-row items-center justify-center gap-1.5 self-center px-3"
      >
        <Icon name="flip" size={16} color={colors['ink-muted']} />
        <Text className="font-body text-xs text-ink-muted">{hint}</Text>
      </Pressable>
    </Pressable>
  );
}

/**
 * The "atout" (US-56) as a signature under the name, between two lines that fade towards the
 * edges, so nothing comes close to the frame. An atout is written in the brand colour between
 * gold lines; a badge (#307) on a plate of its level's metal, as rare as it looks, the lines in
 * that metal.
 */
function Atout({ title, tier }: { title: string; tier: BadgeTier | null }) {
  const { colors } = useTheme();
  const accent = useAccent();
  const line = tier ? colors[TIER_TOKEN[tier]] : accent.block;
  return (
    <View className="flex-row items-center gap-3">
      <FadingLine towards="left" color={line} />
      {tier ? (
        <View className="shrink">
          <TierTitle title={title} tier={tier} />
        </View>
      ) : (
        <Text
          numberOfLines={1}
          className="shrink font-display-bold text-xl uppercase tracking-[2px]"
          style={{ color: accent.text }}
        >
          {title}
        </Text>
      )}
      <FadingLine towards="right" color={line} />
    </View>
  );
}

/** A level's colour token, for the lines on both sides of its title. */
const TIER_TOKEN = {
  BRONZE: 'bronze',
  SILVER: 'silver',
  GOLD: 'gold',
  PLATINUM: 'platinum',
  DIAMOND: 'diamond',
  LEGEND: 'legend',
  MYTHIC: 'mythic',
} as const satisfies Record<BadgeTier, ColorToken>;

function FadingLine({ towards, color }: { towards: 'left' | 'right'; color: string }) {
  const id = `atout-line-${towards}-${color.replace(/\W/g, '')}`;
  return (
    <View className="h-0.5 min-w-4 flex-1">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity={towards === 'left' ? 0 : 0.9} />
            <Stop offset="1" stopColor={color} stopOpacity={towards === 'left' ? 0.9 : 0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function Front({ card, onFlip }: { card: PlayerCard; onFlip: () => void }) {
  const accent = useAccent();
  const lines = radarLines(card);
  const stars = bestIndexes(lines);
  const atout = cardAtout(card.atout);
  const position = card.position ? positionLabel(card.position) : null;
  const foot = footLabel(card.strongFoot);
  const name = card.displayName ?? '';
  const trend = overallTrend(card.overallValue, card.overallChange, card.period ?? DEFAULT_PERIOD);

  return (
    <Face onFlip={onFlip} hint="Touche ou glisse pour retourner">
      <View className="flex-row items-start justify-between">
        <OverallBlock value={card.overallValue} trend={trend} />
        {position || foot ? (
          <View className="items-end gap-0.5 pt-1">
            {position ? (
              <Text className="font-display-bold text-xl uppercase text-ink">{position}</Text>
            ) : null}
            {foot ? <Text className="font-body text-xs text-ink-muted">{foot}</Text> : null}
          </View>
        ) : null}
      </View>

      {/* The photo overlaps the row above: the block and the position frame it. */}
      <View className="-mt-7 items-center gap-1">
        <View className="rounded-full border p-1.5" style={{ borderColor: `${accent.block}4D` }}>
          <Avatar name={name} photoUri={apiUrl(card.photoUrl)} size={100} ringColor={accent.text} />
        </View>
        <Text
          numberOfLines={1}
          className="mt-1 font-display-bold text-[40px] uppercase leading-[42px] text-ink"
        >
          {name}
        </Text>
        {card.handle ? (
          <Text className="font-body text-[13px] text-ink-muted">@{card.handle}</Text>
        ) : null}
      </View>

      {atout ? <Atout title={atout} tier={asBadgeTier(card.atoutTier)} /> : null}

      {/* The six ratings, once: two columns, the best one starred in the brand colour, or every one
          that shares the best rating. */}
      <View className="flex-row flex-wrap gap-x-6 gap-y-3">
        {lines.map((line, index) => {
          const starred = stars.includes(index);
          return (
            <View
              key={line.code}
              accessible
              accessibilityLabel={`${line.name} : ${
                line.shown ? `${formatRating(line.value)} sur 10` : 'pas encore assez de notes'
              }${starred ? ', meilleure note' : ''}`}
              className={`flex-row items-center justify-between gap-1 ${
                // No line under the last row: the card ends there.
                index < lines.length - 2 ? 'border-b border-raised pb-2.5' : ''
              }`}
              style={{ width: '45%', flexGrow: 1 }}
            >
              <Text
                numberOfLines={1}
                className="min-w-0 flex-1 font-display-bold text-base uppercase tracking-wide text-ink-muted"
                style={starred ? { color: accent.text } : undefined}
              >
                {line.name}
              </Text>
              <View className="flex-row items-center gap-1">
                {starred ? <Icon name="star" size={15} color={accent.text} /> : null}
                <Text
                  className={`font-display-bold text-[22px] ${
                    line.shown ? 'text-ink' : 'text-ink-muted'
                  }`}
                  style={starred ? { color: accent.text } : undefined}
                >
                  {formatRating(line.value)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {trend ? <TrendLegend trend={trend} /> : null}
    </Face>
  );
}

const TREND_TONES: Record<Trend['tone'], { border: string; text: string }> = {
  up: { border: 'border-success', text: 'text-success' },
  down: { border: 'border-danger', text: 'text-danger' },
  steady: { border: 'border-line', text: 'text-ink-muted' },
  none: { border: 'border-line', text: 'text-ink-muted' },
};

/** The same badge on the rating and in the legend: the eye links the two. */
function TrendBadge({ trend }: { trend: Trend }) {
  const tone = TREND_TONES[trend.tone];
  return (
    <View className={`rounded-lg border-2 bg-canvas px-1.5 py-0.5 ${tone.border}`}>
      <Text className={`font-body-bold text-xs ${tone.text}`}>{trend.badge}</Text>
    </View>
  );
}

/**
 * The card's legend, at its foot: the trend badge again, then what it means, "de mieux qu’au
 * match d’avant". Without a badge it says why there is none. Read out with the overall rating
 * already when there is a badge.
 */
function TrendLegend({ trend }: { trend: Trend }) {
  return (
    <View
      accessible
      accessibilityLabel={trend.spoken}
      className="max-w-full flex-row items-center gap-2 self-center rounded-xl bg-canvas py-1.5 pl-1.5 pr-3.5"
    >
      {trend.badge ? <TrendBadge trend={trend} /> : <View className="w-0.5" />}
      <Text numberOfLines={1} className="shrink font-body text-xs text-ink-muted">
        {trend.legend}
      </Text>
    </View>
  );
}

/**
 * The overall rating: a square yellow block, slanted like the app's buttons so it never echoes
 * the round photo, a straight gauge at its foot, and the trend as a sticker half off its corner,
 * on the page's colour so green and red both stay readable. The legend at the card's foot says
 * what it is measured against.
 */
function OverallBlock({ value, trend }: { value: number | null | undefined; trend: Trend | null }) {
  const ratio = gaugeRatio(value);
  const accent = useAccent();
  return (
    <View
      accessible
      accessibilityLabel={`Note globale : ${
        value === null || value === undefined ? 'pas encore assez de notes' : formatRating(value)
      }${trend?.badge ? `, ${trend.spoken.toLowerCase()}` : ''}`}
      className="ml-1.5 h-[88px] w-[88px] items-center justify-center rounded-xl border-b-4 pb-2"
      style={{
        transform: [{ skewX: SLANT }],
        backgroundColor: accent.block,
        borderBottomColor: `${accent.onBlock}40`,
      }}
    >
      {/* No sticker when nothing moved: the legend says so. */}
      {trend?.badge && trend.tone !== 'steady' ? (
        <View
          className="absolute -right-[18px] -top-2.5"
          style={{ transform: [{ skewX: UNSLANT }, { rotate: '6deg' }] }}
        >
          <TrendBadge trend={trend} />
        </View>
      ) : null}
      <View className="items-center" style={{ transform: [{ skewX: UNSLANT }] }}>
        <Text
          className="font-display-bold text-[46px] leading-[44px]"
          style={{ color: accent.onBlock }}
        >
          {formatRating(value)}
        </Text>
        <Text
          className="font-body-bold text-[9px] tracking-[2px]"
          style={{ color: accent.onBlock }}
        >
          GLOBALE
        </Text>
      </View>
      <View
        className="absolute bottom-2 left-2.5 right-2.5 h-1 overflow-hidden rounded-sm"
        style={{ backgroundColor: `${accent.onBlock}33` }}
      >
        <View
          className="h-full rounded-sm"
          style={{ width: `${ratio * 100}%`, backgroundColor: accent.onBlock }}
        />
      </View>
    </View>
  );
}

function Back({
  card,
  best,
  ownCard,
  followUp,
  onFlip,
}: {
  card: PlayerCard;
  best?: BestMatch | null;
  ownCard: boolean;
  followUp?: FollowUp | null;
  onFlip: () => void;
}) {
  const signed = card.signedRatings ?? [];
  const rated = card.matchesRated ?? 0;
  const ratedBy = card.ratedBy ?? 0;
  // One match on the player's own card: the teammates' signed ratings and the follow-up, one at a
  // time behind two tabs. The signers first when there are some.
  const both = !!followUp && isOneMatch(card.period ?? DEFAULT_PERIOD);
  const [tab, setTab] = useState<BackTab>(signed.length > 0 ? 'signed' : 'tracking');

  return (
    <Face onFlip={onFlip} hint="Touche ou glisse pour revenir">
      <View className="flex-row gap-2">
        <Tile value={formatRating(card.fairPlay?.value)} label="Fair-play" tone="text-fair-play" />
        <Tile value={String(ratedBy)} label={ratedBy > 1 ? 'Votants' : 'Votant'} />
        <Tile value={String(rated)} label={rated > 1 ? 'Matchs notés' : 'Match noté'} />
      </View>

      {both ? (
        <View className="min-h-0 flex-1">
          <BackTabs value={tab} onChange={setTab} signedCount={signed.length} />
          {tab === 'signed' ? (
            <SignedList card={card} ownCard={ownCard} />
          ) : (
            <FollowUpList followUp={followUp} />
          )}
        </View>
      ) : signed.length > 0 ? (
        <View className="min-h-0 flex-1">
          <BackTitle>Avis du vestiaire</BackTitle>
          <SignedList card={card} ownCard={ownCard} />
        </View>
      ) : followUp ? (
        <View className="min-h-0 flex-1">
          <BackTitle>Mon suivi</BackTitle>
          <FollowUpList followUp={followUp} />
        </View>
      ) : (
        <Text className="flex-1 font-body text-sm text-ink-muted">
          Les notes sont anonymes, sauf celles que {ownCard ? 'tes potes' : 'les joueurs'}{' '}
          choisissent de signer.
        </Text>
      )}

      {best ? <BestMatchTicket best={best} /> : null}
    </Face>
  );
}

type BackTab = 'signed' | 'tracking';

/**
 * The two parts of a one-match card's back, as tabs: the title of the one shown in yellow over a
 * slanted bar, the other in grey. "Avis du vestiaire" counts the signed ratings.
 */
function BackTabs({
  value,
  onChange,
  signedCount,
}: {
  value: BackTab;
  onChange: (tab: BackTab) => void;
  signedCount: number;
}) {
  const accent = useAccent();
  const tabs: { value: BackTab; label: string; count?: number }[] = [
    { value: 'signed', label: 'Avis du vestiaire', count: signedCount },
    { value: 'tracking', label: 'Mon suivi' },
  ];
  return (
    <View accessibilityRole="tablist" className="flex-row gap-5 pb-1">
      {tabs.map((item) => {
        const selected = item.value === value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={
              item.count === undefined ? item.label : `${item.label}, ${item.count} signées`
            }
            onPress={() => onChange(item.value)}
            className="min-h-11 justify-center gap-1"
          >
            <View className="flex-row items-center gap-1.5">
              <Text
                numberOfLines={1}
                className="font-display-bold text-[17px] uppercase tracking-wide text-ink-muted"
                style={selected ? { color: accent.text } : undefined}
              >
                {item.label}
              </Text>
              {item.count !== undefined ? (
                <View
                  className="min-w-5 items-center rounded-md bg-raised px-1"
                  style={selected ? { backgroundColor: accent.block } : undefined}
                >
                  <Text
                    className="font-body-bold text-[11px] leading-4 text-ink-muted"
                    style={selected ? { color: accent.onBlock } : undefined}
                  >
                    {item.count}
                  </Text>
                </View>
              ) : null}
            </View>
            <View
              className="h-[3px] rounded-full"
              style={{
                transform: [{ skewX: '-20deg' }],
                backgroundColor: selected ? accent.block : 'transparent',
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The ratings teammates signed, with how many stayed anonymous. As tall as the front: more
 * signers scroll inside, the thin scrollbar in the card's margin, and the last row fades out to
 * say the list goes on.
 */
function SignedList({ card, ownCard }: { card: PlayerCard; ownCard: boolean }) {
  const signed = card.signedRatings ?? [];
  if (signed.length === 0) {
    return (
      <View className="gap-1 rounded-2xl bg-canvas p-4">
        <Text className="font-body-bold text-sm text-ink">Personne n’a signé cette fois</Text>
        <Text className="font-body text-[13px] leading-[18px] text-ink-muted">
          Les notes sont anonymes, sauf celles que {ownCard ? 'tes potes' : 'les joueurs'}{' '}
          choisissent de signer.
        </Text>
      </View>
    );
  }
  const anonymous = anonymousLine(card.ratedBy ?? 0, signed.length);
  return (
    <>
      {anonymous ? (
        <Text numberOfLines={1} className="pb-1 font-body text-[11px] text-ink-muted">
          {anonymous}
        </Text>
      ) : null}
      <View className="-mr-3 min-h-0 flex-1">
        <ScrollView nestedScrollEnabled className={`flex-1 ${FINE_SCROLLBAR}`}>
          <View className="pb-5 pr-2">
            {signed.map((rating, index) => (
              <SignedRow key={rating.raterId ?? index} rating={rating} />
            ))}
          </View>
        </ScrollView>
        <ListFade />
      </View>
    </>
  );
}

/**
 * "Mon suivi" (US-36): what went up, what to work on with a tip, the stats that stand out, and
 * what they are measured against. As tall as the room left on the back: more scrolls inside,
 * like the signers.
 */
function FollowUpList({ followUp }: { followUp: FollowUp }) {
  return (
    <>
      <Text numberOfLines={1} className="pb-1.5 font-body text-[11px] text-ink-muted">
        {followUp.against[0].toUpperCase() + followUp.against.slice(1)}
      </Text>
      {followUp.remarks.length > 0 ? (
        <View className="-mr-3 min-h-0 flex-1">
          <ScrollView nestedScrollEnabled className={`flex-1 ${FINE_SCROLLBAR}`}>
            <View className="gap-2.5 pb-6 pr-2">
              {followUp.remarks.map((remark) => (
                <RemarkRow key={remark.kind} remark={remark} />
              ))}
            </View>
          </ScrollView>
          <ListFade />
        </View>
      ) : (
        <View className="gap-1 rounded-2xl bg-canvas p-4">
          <Text className="font-body-bold text-sm text-ink">{followUp.empty.title}</Text>
          <Text className="font-body text-[13px] leading-[18px] text-ink-muted">
            {followUp.empty.body}
          </Text>
        </View>
      )}
    </>
  );
}

const REMARK_LOOKS: Record<Remark['kind'], { icon: IconName; color: ColorToken; text: string }> = {
  progress: { icon: 'trend-up', color: 'success', text: 'text-success' },
  work: { icon: 'target', color: 'series-4', text: 'text-series-4' },
  stats: { icon: 'trophy', color: 'brand', text: 'text-brand' },
};

/** One remark: a slanted chip with its icon, the kind and its number, the title, the advice. */
function RemarkRow({ remark }: { remark: Remark }) {
  const { colors } = useTheme();
  const look = REMARK_LOOKS[remark.kind];
  return (
    <View
      accessible
      accessibilityLabel={remark.spoken}
      className="flex-row items-start gap-3 rounded-2xl bg-canvas p-3"
    >
      <View
        className="h-[34px] w-[34px] items-center justify-center rounded-[9px] border-2 bg-surface"
        style={{ borderColor: colors[look.color], transform: [{ skewX: '-8deg' }] }}
      >
        <View style={{ transform: [{ skewX: '8deg' }] }}>
          <Icon name={look.icon} size={18} color={colors[look.color]} strokeWidth={2.4} />
        </View>
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className={`font-body-bold text-[11px] uppercase tracking-wider ${look.text}`}>
            {remark.label}
          </Text>
          <Text className={`font-display-bold text-[17px] ${look.text}`}>{remark.figure}</Text>
        </View>
        <Text className="font-body-bold text-sm leading-[18px] text-ink">{remark.title}</Text>
        <Text className="font-body text-[13px] leading-[18px] text-ink-muted">{remark.body}</Text>
      </View>
    </View>
  );
}

/**
 * "Ton meilleur match" as a ticket that opens the match card: the title and where it leads on
 * one line, then the day in a slanted yellow block with its year, the place in full, what the
 * player did as chips, the rating.
 */
function BestMatchTicket({ best }: { best: BestMatch }) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={best.spoken}
      onPress={(event) => {
        zoomFrom(event);
        router.navigate({ pathname: '/match-card', params: { matchId: best.matchId } });
      }}
      className="gap-2 rounded-2xl border bg-canvas px-3 pb-2.5 pt-2 active:opacity-70"
      style={{ borderColor: `${accent.block}66` }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="shrink flex-row items-center gap-1">
          <Icon name="star" size={13} color={accent.text} strokeWidth={2.4} />
          <Text
            numberOfLines={1}
            className="font-body-bold text-[11px] uppercase tracking-wide"
            style={{ color: accent.text }}
          >
            Ton meilleur match
          </Text>
        </View>
        <View className="flex-row items-center">
          <Text className="font-body-semibold text-[11px]" style={{ color: accent.text }}>
            Carte du match
          </Text>
          <Icon name="chevron-right" size={14} color={accent.text} strokeWidth={2.4} />
        </View>
      </View>
      <View className="flex-row items-center gap-2.5">
        <View
          className="h-[50px] w-[42px] items-center justify-center rounded-lg"
          style={{ backgroundColor: accent.block, transform: [{ skewX: '-8deg' }] }}
        >
          <View className="items-center" style={{ transform: [{ skewX: '8deg' }] }}>
            <Text className="font-display-bold text-xl leading-5" style={{ color: accent.onBlock }}>
              {best.day}
            </Text>
            <Text
              className="font-display-bold text-[11px] uppercase leading-3"
              style={{ color: accent.onBlock }}
            >
              {best.month}
            </Text>
            <Text className="font-body-bold text-[9px] leading-3" style={{ color: accent.onBlock }}>
              {best.year}
            </Text>
          </View>
        </View>
        <View className="min-w-0 flex-1 gap-1">
          {best.place ? (
            <Text className="font-body-bold text-sm leading-[17px] text-ink">{best.place}</Text>
          ) : null}
          {best.chips.length > 0 ? (
            <View className="flex-row flex-wrap gap-1.5">
              {best.chips.map((chip) => (
                <View key={chip} className="rounded-md bg-raised px-1.5 py-px">
                  <Text className="font-body-semibold text-[11px] text-ink">{chip}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
        <View className="items-center">
          <Text className="font-display-bold text-[28px] leading-7" style={{ color: accent.text }}>
            {best.rating}
          </Text>
          <Text className="font-body text-[10px] text-ink-muted">de moyenne</Text>
        </View>
      </View>
    </Pressable>
  );
}

/** The foot of the scrolling list, fading into the card. */
function ListFade() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" className="absolute bottom-0 left-0 right-3 h-8">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="list-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.surface} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.surface} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#list-fade)" />
      </Svg>
    </View>
  );
}

function BackTitle({ children }: { children: string }) {
  const accent = useAccent();
  return (
    <Text
      className="font-display-bold text-[17px] uppercase tracking-wide"
      style={{ color: accent.text }}
    >
      {children}
    </Text>
  );
}

function Tile({
  value,
  label,
  tone = 'text-ink',
}: {
  value: string;
  label: string;
  tone?: string;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${label} : ${value}`}
      className="flex-1 items-center rounded-2xl bg-canvas px-1 py-2.5"
    >
      <Text className={`font-display-bold text-3xl ${tone}`}>{value}</Text>
      <Text className="font-body text-[11px] text-ink-muted">{label}</Text>
    </View>
  );
}

/** A signer, the overall they gave, and their rating per category in small columns, all of them seen. */
function SignedRow({ rating }: { rating: SignedRating }) {
  const accent = useAccent();
  const name = rating.raterName ?? '';
  const scores = signedScoreRows(rating);
  return (
    <View
      accessible
      accessibilityLabel={`${signedRatingTitle(rating)}. ${scores
        .map((row) => `${row.name} ${row.value}`)
        .join(', ')}`}
      className="flex-row items-center gap-3 border-b border-raised py-2.5"
    >
      <Avatar name={name} photoUri={apiUrl(rating.raterPhotoUrl)} size={32} ring="surface" />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
          {name}
        </Text>
        {scores.length > 0 ? (
          <View className="mt-1 flex-row justify-between">
            {scores.map((row) => (
              <View key={row.code} className="items-center">
                <Text className="font-body text-[9px] leading-3 text-ink-muted">{row.short}</Text>
                <Text className="font-body-semibold text-[11px] leading-4 text-ink">
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <View className="rounded-lg px-2 py-0.5" style={{ backgroundColor: accent.block }}>
        <Text className="font-display-bold text-lg" style={{ color: accent.onBlock }}>
          {formatRating(rating.overall)}
        </Text>
      </View>
    </View>
  );
}
