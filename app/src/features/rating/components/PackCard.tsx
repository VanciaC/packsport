import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { positionLabel } from '@/features/sport';
import type { components } from '@/shared/api/schema';
import { apiUrl } from '@/shared/config';
import { ThemeScope, useTheme, type ColorToken } from '@/shared/theme';
import {
  ARROW,
  BAND,
  cardArt,
  cardBox,
  cardInk,
  cardTop,
  crestOf,
  type CardArt,
  type CardBox,
} from '@/shared/theme/cardArt';
import { Avatar, FlipCard, Icon, Notice, type IconName, zoomFrom } from '@/shared/ui';

import { BestStar } from './BestStar';
import { CardInkContext, useAccent } from './CardFrame';
import { CardReverse, CardStage } from './CardStage';
import { useCardsPaused } from '../model/cardMotion';
import { cardSkin, type CardSkin } from '../model/cardSkin';
import { cardAtout, footLabel, formatRating } from '../model/cardDisplay';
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

/** Before the card is measured: about a phone's. */
const UNMEASURED = 358;
/** Kept free above and below the card in a low window, in px: the page's bars (#338). */
const AROUND = 150;
/** The card gets no narrower for a low window: its texts stay readable, and the page scrolls. */
const NARROWEST = 300;

/**
 * The signers' scrollbar on the web: a 4 px rounded line without arrows, in room kept for it so
 * the rows never shift. Firefox, which cannot style it that far, gets its own thin one.
 */
const FINE_SCROLLBAR =
  '[scrollbar-gutter:stable] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line supports-[not_selector(::-webkit-scrollbar)]:[scrollbar-width:thin]';

/**
 * The player card of "Mon Pack" (#281), a trading card that turns over. Its drawing (#317) is
 * `CardStage`'s: the frame, the background, the aura, the crest and the overall rating, in the
 * pieces the player picked. Its texts are here. The front: the rating with its change and the
 * position under it, the photo where the player wants it (#336, #338), the name and strong foot, the
 * title (US-56, #307) and the six ratings once, the best one starred. A tap anywhere, or a swipe left or right, turns it over. The back, without a title: fair-play, voters,
 * matches rated, the signed ratings (US-58) on one match, or on "Mon Pack" over a period the
 * follow-up with tips (US-36), and the best match. On the web, Escape or a click beside the card
 * turns it back, like closing a dialog.
 *
 * Also the card of a match from the history and of a player's profile (US-61), without the best
 * match. The new-card ceremony (#304) reveals this same card.
 */
export function PackCard({
  card,
  best,
  ownCard = true,
  followUp,
  width: given,
}: {
  card: PlayerCard;
  /** "Ton meilleur match" on the back; left out on someone else's card or one match. */
  best?: BestMatch | null;
  /** "Mon suivi" on the back (US-36): only on the player's own card. */
  followUp?: FollowUp | null;
  /** "Ton meilleur match" or a third person's words. */
  ownCard?: boolean;
  /** Its width in px, when the page works it out (the editor, #319); else all there is. */
  width?: number;
}) {
  const [flipped, setFlipped] = useState(false);
  // #300: the look its player picked, for whoever opens the card.
  const skin = cardSkin(card.look);
  const art = cardArt(
    card.look,
    crestOf({
      title: card.atout,
      family: card.atoutFamily,
      tier: card.atoutTier,
      code: card.atoutCode,
    }),
  );
  const box = cardBox(art);
  const [measured, setMeasured] = useState(UNMEASURED);
  const { height: windowHeight } = useWindowDimensions();
  // As wide as its place, and no higher than the window: it is seen whole.
  const highest = Math.max(NARROWEST, ((windowHeight - AROUND) * box.width) / box.height);
  const width = given ?? Math.min(measured, Math.floor(highest));
  const scale = width / box.width;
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
    // The card is always a night one, whatever the player's theme: its drawings are.
    // Its aura goes past its place: behind what is around it on the page, never over it.
    <ThemeScope scheme="dark" style={{ zIndex: -1 }}>
      <CardInkContext.Provider value={cardInk(art)}>
        <View onLayout={(event) => setMeasured(event.nativeEvent.layout.width || UNMEASURED)}>
          <View ref={frame} style={{ width, alignSelf: 'center' }}>
            <FlipCard
              flipped={flipped}
              onFlip={setFlipped}
              lit={false}
              front={
                <Front
                  card={card}
                  look={{ art, skin, scale }}
                  box={box}
                  still={flipped}
                  onFlip={() => setFlipped(true)}
                />
              }
              back={
                <CardReverse art={art} skin={skin} scale={scale}>
                  <Back
                    card={card}
                    best={best}
                    ownCard={ownCard}
                    followUp={followUp}
                    box={box}
                    scale={scale}
                    onFlip={() => setFlipped(false)}
                  />
                </CardReverse>
              }
            />
          </View>
        </View>
      </CardInkContext.Provider>
    </ThemeScope>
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
 * Where the front's texts go, in the card's world (see `cardArt`): the same place on every screen,
 * enlarged or reduced as a whole with the drawing around them.
 */
const placed = (box: CardBox) => (left: number, top: number, width: number) => ({
  position: 'absolute' as const,
  left: left - box.left,
  top: top - box.top,
  width,
});

function Front({
  card,
  look,
  box,
  still,
  onFlip,
}: {
  card: PlayerCard;
  look: { art: CardArt; skin: CardSkin; scale: number };
  box: CardBox;
  /** The card is turned over: nothing to move on this side. */
  still: boolean;
  onFlip: () => void;
}) {
  const accent = useAccent();
  const { colors } = useTheme();
  // #326: paused on this screen only.
  const [paused] = useCardsPaused();
  const lines = radarLines(card);
  const stars = bestIndexes(lines);
  const title = cardAtout(card.atout);
  const position = card.position ? positionLabel(card.position) : null;
  const foot = footLabel(card.strongFoot);
  const name = card.displayName ?? '';
  // Its player may hide how their rating moves (#336).
  const trend =
    card.look?.settings?.trend === false
      ? null
      : overallTrend(card.overallValue, card.overallChange, card.period ?? DEFAULT_PERIOD);
  const mark = trend?.change ? { up: trend.tone === 'up', text: trend.change } : null;
  const at = placed(box);
  // Where they chose to put their photo (#338).
  const top = cardTop(look.art.layout);
  const world = {
    width: box.width,
    height: box.height,
    transform: [{ scale: look.scale }],
    transformOrigin: 'top left',
  };

  return (
    <Pressable accessible={false} onPress={onFlip}>
      <CardStage
        {...look}
        value={formatRating(card.overallValue)}
        trend={mark}
        titled={title !== null}
        animated={!still && !paused}
      >
        <View style={world}>
          {position ? (
            <View
              className="items-center"
              style={at(
                top.position.x - top.position.width / 2,
                mark ? top.position.top : top.position.bare,
                top.position.width,
              )}
            >
              <Text
                numberOfLines={1}
                className="font-display-bold text-[19px] uppercase leading-6 text-ink"
                // No veil up there: a shadow close to the letters keeps them apart from any background.
                style={{
                  textShadowColor: colors.canvas,
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 5,
                }}
              >
                {position}
              </Text>
            </View>
          ) : null}

          <View
            style={at(
              top.photo.x - top.photo.r + 2,
              top.photo.y - top.photo.r + 2,
              2 * top.photo.r - 4,
            )}
          >
            <Avatar
              name={name}
              photoUri={apiUrl(card.photoUrl)}
              size={2 * top.photo.r - 4}
              ringColor="transparent"
            />
          </View>
          <View className="items-center" style={at(-146, 227, 292)}>
            <Text
              numberOfLines={1}
              className="font-display-bold text-[42px] uppercase leading-[46px] text-ink"
            >
              {name}
            </Text>
            {card.handle || foot ? (
              // A long handle is cut before the strong foot is.
              <View className="max-w-full flex-row">
                {card.handle ? (
                  <Text
                    numberOfLines={1}
                    className="shrink font-body text-[13px] leading-4 text-ink-muted"
                  >
                    @{card.handle}
                  </Text>
                ) : null}
                {foot ? (
                  <Text className="font-body text-[13px] leading-4 text-ink-muted">
                    {card.handle ? ` · ${foot}` : foot}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* The title, an atout (US-56) or a badge (#307), on the band the drawing lays for it. */}
          {title ? (
            <View
              className="items-center justify-center"
              style={[at(-BAND.half + 6, BAND.top, 2 * BAND.half - 12), { height: BAND_HEIGHT }]}
            >
              <Text
                numberOfLines={1}
                className="font-display-bold uppercase"
                style={{
                  color: accent.onBlock,
                  fontSize: titleSize(title),
                  lineHeight: BAND_HEIGHT - 2,
                }}
              >
                {title}
              </Text>
            </View>
          ) : null}

          {/* The six ratings, once: two columns, the best one starred in the card's colour, or
              every one that shares the best rating. */}
          <View className="flex-row flex-wrap justify-between" style={at(-142, 336, 284)}>
            {lines.map((line, index) => {
              const starred = stars.includes(index);
              return (
                <View
                  key={line.code}
                  accessible
                  accessibilityLabel={`${line.name} : ${
                    line.shown ? `${formatRating(line.value)} sur 10` : 'pas encore assez de notes'
                  }${starred ? ', meilleure note' : ''}`}
                  className="h-[43px] w-[136px] flex-row items-center justify-between gap-1"
                >
                  <Text
                    numberOfLines={1}
                    className="min-w-0 flex-1 font-display-bold uppercase text-ink"
                    // "Jeu collectif" holds whole, next to its star.
                    style={{
                      fontSize: line.name.length > 10 ? 15 : 18,
                      ...(starred ? { color: accent.text } : null),
                    }}
                  >
                    {line.name}
                  </Text>
                  {starred ? (
                    // #367: filled, and shining in the aura's light when the card has one.
                    <BestStar
                      color={accent.text}
                      aura={look.art.fx === 'none' ? null : look.art.glow[0]}
                      animated={!still && !paused}
                    />
                  ) : null}
                  <Text
                    className={`font-display-bold text-[27px] ${
                      line.shown ? 'text-ink' : 'text-ink-muted'
                    }`}
                    style={line.shown ? { color: accent.text } : undefined}
                  >
                    {formatRating(line.value)}
                  </Text>
                </View>
              );
            })}
          </View>

          {trend ? (
            <View className="items-center" style={at(-134, 466, 268)}>
              <TrendLegend trend={trend} />
            </View>
          ) : null}
          <View className="items-center" style={at(-60, 497, 120)}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Touche ou glisse pour retourner"
              hitSlop={10}
              onPress={onFlip}
              className="h-7 flex-row items-center gap-1.5 px-3"
            >
              <Icon name="flip" size={15} color={colors['ink-muted']} />
              <Text className="font-body text-xs text-ink-muted">Retourner</Text>
            </Pressable>
          </View>
        </View>
      </CardStage>
      {/* Over the drawing, where the overall rating and its change are painted: what they say. */}
      <View pointerEvents="none" className="absolute left-0 top-0" style={world}>
        <View
          accessible
          accessibilityLabel={`Note globale : ${
            card.overallValue === null || card.overallValue === undefined
              ? 'pas encore assez de notes'
              : formatRating(card.overallValue)
          }${trend && trend.tone !== 'none' ? `, ${trend.spoken.toLowerCase()}` : ''}`}
          style={[
            at(
              top.rating.x - top.rating.room / 2,
              top.rating.y - top.rating.high / 2,
              top.rating.room,
            ),
            { height: top.rating.high },
          ]}
        />
      </View>
    </Pressable>
  );
}

const BAND_HEIGHT = BAND.bottom - BAND.top;

/** The title at its size, or smaller to hold whole on the band. */
const titleSize = (title: string) => Math.min(22, (2 * BAND.half - 16) / (title.length * 0.5));

/**
 * The card's legend, under its ratings: the change again, as on its band, then what it means, "de
 * mieux qu’au match d’avant". Without a change it says why. Read out with the overall rating
 * already when there is one.
 */
function TrendLegend({ trend }: { trend: Trend }) {
  const { text } = useAccent();
  return (
    <View
      accessible
      accessibilityLabel={trend.spoken}
      className="max-w-full flex-row items-center gap-1.5 self-center"
    >
      {trend.change ? (
        <>
          <Svg width={12} height={11} viewBox="-7 -6 14 12">
            <Path
              d={ARROW}
              fill={text}
              transform={trend.tone === 'up' ? undefined : 'scale(1 -1)'}
            />
          </Svg>
          <Text className="font-display-bold text-[17px] leading-5" style={{ color: text }}>
            {trend.change}
          </Text>
        </>
      ) : null}
      <Text numberOfLines={1} className="shrink font-body text-xs text-ink-muted">
        {trend.legend}
      </Text>
    </View>
  );
}

function Back({
  card,
  best,
  ownCard,
  followUp,
  box,
  scale,
  onFlip,
}: {
  card: PlayerCard;
  best?: BestMatch | null;
  ownCard: boolean;
  followUp?: FollowUp | null;
  box: CardBox;
  scale: number;
  onFlip: () => void;
}) {
  const { colors } = useTheme();
  const signed = card.signedRatings ?? [];
  const rated = card.matchesRated ?? 0;
  const ratedBy = card.ratedBy ?? 0;
  // One match on the player's own card: the teammates' signed ratings and the follow-up, one at a
  // time behind two tabs. The signers first when there are some.
  const both = !!followUp && isOneMatch(card.period ?? DEFAULT_PERIOD);
  const [tab, setTab] = useState<BackTab>(signed.length > 0 ? 'signed' : 'tracking');

  return (
    // Placed with the card, but its texts keep their size: it is a page to read.
    <Pressable
      accessible={false}
      onPress={onFlip}
      className="absolute gap-4"
      style={{
        left: (-BACK.half - box.left) * scale,
        top: (BACK.top - box.top) * scale,
        width: 2 * BACK.half * scale,
        height: (BACK.bottom - BACK.top) * scale,
      }}
    >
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Touche ou glisse pour revenir"
        hitSlop={10}
        onPress={onFlip}
        className="h-7 flex-row items-center gap-1.5 self-center px-3"
      >
        <Icon name="flip" size={16} color={colors['ink-muted']} />
        <Text className="font-body text-xs text-ink-muted">Retourner</Text>
      </Pressable>
    </Pressable>
  );
}

/** Where the back's texts are, in the card's world: inside every outline. */
const BACK = { half: 154, top: 30, bottom: 552 };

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
            aria-selected={selected}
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
  const { back } = useAccent();
  return (
    <View pointerEvents="none" className="absolute bottom-0 left-0 right-3 h-8">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="list-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={back} stopOpacity={0} />
            <Stop offset="1" stopColor={back} stopOpacity={1} />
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
