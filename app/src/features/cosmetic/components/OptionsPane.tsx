import { Sparkles } from 'lucide-react-native';
import { router } from 'expo-router';
import { Fragment, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';

import { BadgeEmblem, TIER_LABELS, type Badge } from '@/features/badge';
import { CardSample } from '@/features/rating';
import { useTheme } from '@/shared/theme';
import { COLOURS, crestOf } from '@/shared/theme/cardArt';
import {
  Icon,
  NATIVE_DRIVER,
  SideScroll,
  useDebouncedValue,
  useHoldTabSwipe,
  useReducedMotion,
} from '@/shared/ui';

import {
  isWorn,
  rewardProgress,
  wearing,
  type CardReward,
  type RewardKind,
} from '../model/cardRewards';
import {
  CATEGORIES,
  isMythicPiece,
  isSetWorn,
  KINDS_OF,
  mythicSets,
  wearingSet,
  type CardTitle,
  type Category,
  type Draft,
} from '../model/editor';
import { NAME_HEIGHT, OptionTile } from './OptionTile';
import { StarterEmblem } from './StarterEmblem';

/** An option touched: what the line above the options says of it. */
export type Told = { title: string; detail: string; locked: boolean };

/** A title to choose, with the badge it comes from. */
export type TitleChoice = CardTitle & { badge: Badge | null };

export type Player = { name: string; value: string; photoUri: string | null };

const GAP = 10;
/** A tile on a phone, and at least on a wide window. */
const PHONE_TILE = 108;
const WIDE_TILE = 124;
/** The titles come in by parts: a long list of emblems must not hold the opening of the tab. */
const PART = 14;

/**
 * The options of a category (#319), each the player's own card with that option on it: a strip to
 * swipe on a phone, a grid on a wide window. They come in from the side of the tab chosen.
 */
export function OptionsPane({
  category,
  draft,
  rewards,
  titles,
  player,
  wide,
  onPick,
  onTell,
}: {
  category: Category;
  draft: Draft;
  rewards: readonly CardReward[];
  titles: readonly TitleChoice[];
  player: Player;
  wide: boolean;
  onPick: (draft: Draft, told: Told) => void;
  /** A locked option: how to get it. */
  onTell: (told: Told) => void;
}) {
  const reduced = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolledFor = useRef<Category | null>(null);
  // The pictures follow once the card has changed, not at every step of a slider.
  const shown = useDebouncedValue(draft, 180);
  // Two fingers sideways move the strip, not the tab of the app.
  useHoldTabSwipe(true);

  // The options slide in from the side the category is on.
  const [enter] = useState(() => new Animated.Value(1));
  const [from, setFrom] = useState({ category, side: 1 });
  if (from.category !== category) {
    const place = (value: Category) => CATEGORIES.findIndex((each) => each.value === value);
    setFrom({ category, side: place(category) > place(from.category) ? 1 : -1 });
  }
  useEffect(() => {
    if (reduced) {
      enter.setValue(1);
      return;
    }
    enter.setValue(0);
    Animated.spring(enter, {
      toValue: 1,
      damping: 26,
      stiffness: 240,
      mass: 1,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [category, reduced, enter]);

  const columns = Math.max(2, Math.floor((size.width + GAP) / (WIDE_TILE + GAP)));
  const tile = wide ? Math.floor((size.width - 1 - GAP * (columns - 1)) / columns) : PHONE_TILE;
  // Four pixels of borders around the picture and the name.
  const picture = wide ? Math.round(tile * 1.22) : Math.max(64, size.height - NAME_HEIGHT - 4);

  /** Brings the option on the card into sight when the category opens. */
  const reveal = (x: number, y: number) => {
    if (scrolledFor.current === category) return;
    scrolledFor.current = category;
    scroll.current?.scrollTo(
      wide
        ? { y: Math.max(0, y - picture / 2), animated: false }
        : { x: Math.max(0, x - (size.width - tile) / 2), animated: false },
    );
  };
  const option = (key: string, worn: boolean, children: ReactNode) => (
    <View
      key={key}
      onLayout={
        worn ? (event) => reveal(event.nativeEvent.layout.x, event.nativeEvent.layout.y) : undefined
      }
    >
      {children}
    </View>
  );
  const sample = (look: Draft['look'], dimmed: boolean, part: 'card' | 'rating' = 'card') => (
    <CardSample
      look={look}
      badge={shown.title && crestOf({ ...shown.title, code: shown.title.value })}
      face={{ ...player, title: shown.title?.title ?? null }}
      part={part}
      width={tile - 4}
      height={picture}
      dimmed={dimmed}
    />
  );

  const piece = (reward: CardReward) => {
    const worn = isWorn(draft.look, reward);
    const progress = rewardProgress(reward);
    const goal = `${reward.goal}${progress ? ` (${progress})` : ''}`;
    const told = {
      title: reward.title,
      detail: reward.unlocked ? '' : goal,
      locked: !reward.unlocked,
    };
    return option(
      `${reward.kind}-${reward.code}`,
      worn,
      <OptionTile
        label={reward.title}
        width={tile}
        height={picture}
        worn={worn}
        locked={reward.unlocked ? null : goal}
        isNew={reward.isNew}
        mythic={isMythicPiece(reward)}
        onPress={() =>
          reward.unlocked
            ? onPick({ ...draft, look: wearing(draft.look, reward) }, told)
            : onTell(told)
        }
      >
        {sample(
          wearing(shown.look, reward),
          !reward.unlocked,
          KINDS_OF.RATING.includes(reward.kind) ? 'rating' : 'card',
        )}
        {reward.kind === 'ACCENT' ? <Swatch code={reward.code} /> : null}
      </OptionTile>,
    );
  };
  const ofKind = (kind: RewardKind) => rewards.filter((reward) => reward.kind === kind);

  const content = () => {
    if (category === 'TITLE') {
      return (
        <Titles
          draft={draft}
          titles={titles}
          tile={tile}
          picture={picture}
          wide={wide}
          option={option}
          onPick={onPick}
        />
      );
    }
    if (category === 'MYTHIC') {
      return mythicSets(rewards).map((set) => {
        const worn = isSetWorn(draft.look, set);
        const told = {
          title: set.title,
          detail: set.unlocked ? 'Cadre, fond et aura' : set.goal,
          locked: !set.unlocked,
        };
        return option(
          set.code,
          worn,
          <OptionTile
            label={set.title}
            width={tile}
            height={picture}
            worn={worn}
            locked={set.unlocked ? null : set.goal}
            isNew={set.isNew}
            mythic
            onPress={() =>
              set.unlocked
                ? onPick({ ...draft, look: wearingSet(draft.look, set) }, told)
                : onTell(told)
            }
          >
            {sample(wearingSet(shown.look, set), !set.unlocked)}
          </OptionTile>,
        );
      });
    }
    if (category === 'RATING') {
      return (
        <>
          <Heading wide={wide} title="Forme" />
          {ofKind('RATING_SHAPE').map(piece)}
          <Heading wide={wide} title="Style" />
          {ofKind('RATING_STYLE').map(piece)}
        </>
      );
    }
    const [kind] = KINDS_OF[category];
    const pieces = ofKind(kind!);
    const mythic = pieces.filter(isMythicPiece);
    return (
      <>
        {pieces.filter((reward) => !isMythicPiece(reward)).map(piece)}
        {mythic.length > 0 ? <Heading wide={wide} title="Mythique" mythic /> : null}
        {mythic.map(piece)}
      </>
    );
  };

  const label = CATEGORIES.find((each) => each.value === category)!.label;
  return (
    <View className="min-h-0 flex-1">
      {/* Measured apart from what scrolls: the tiles are made for the room there is. */}
      <View
        className="min-h-0 flex-1"
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setSize((now) =>
            Math.abs(now.width - width) < 1 && Math.abs(now.height - height) < 1
              ? now
              : { width, height },
          );
        }}
      >
        {size.width === 0 ? null : (
          <Animated.View
            style={{
              flex: 1,
              minHeight: 0,
              opacity: enter,
              transform: [
                {
                  translateX: enter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [from.side * 48, 0],
                  }),
                },
              ],
            }}
          >
            {wide ? (
              <ScrollView
                key={category}
                ref={scroll}
                showsVerticalScrollIndicator={false}
                contentContainerClassName="flex-row flex-wrap pb-6"
                contentContainerStyle={{ gap: GAP }}
                accessibilityRole="radiogroup"
                accessibilityLabel={label}
              >
                {content()}
              </ScrollView>
            ) : (
              <SideScroll
                key={category}
                scrollRef={scroll}
                on="surface"
                className="min-h-0 flex-1"
                contentClassName="gap-2.5 px-4"
                accessibilityRole="radiogroup"
                accessibilityLabel={label}
              >
                {content()}
              </SideScroll>
            )}
          </Animated.View>
        )}
      </View>
    </View>
  );
}

/** What comes next in the list: across the grid, or a narrow column in the strip. */
function Heading({
  title,
  wide,
  mythic = false,
}: {
  title: string;
  wide: boolean;
  mythic?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="header"
      className={
        wide ? 'w-full flex-row items-center gap-2 pt-2' : 'items-center justify-center gap-1 px-1'
      }
    >
      {mythic ? <Sparkles size={18} color={colors.mythic} /> : null}
      <Text
        className={`font-display-bold uppercase ${wide ? 'text-xl' : 'text-base'} ${mythic ? 'text-mythic' : 'text-ink-muted'}`}
      >
        {title}
      </Text>
    </View>
  );
}

/** The colour itself, on the corner of the card that wears it. */
function Swatch({ code }: { code: string }) {
  const colour = COLOURS[code];
  if (!colour) return null;
  return (
    <View
      className="absolute bottom-1.5 right-1.5 h-6 w-6 rounded-full border-2 border-ink"
      style={{ backgroundColor: colour[0] }}
    />
  );
}

/** The titles I can show: none, my badges, the rarest first, then the atouts open to everyone. */
function Titles({
  draft,
  titles,
  tile,
  picture,
  wide,
  option,
  onPick,
}: {
  draft: Draft;
  titles: readonly TitleChoice[];
  tile: number;
  picture: number;
  wide: boolean;
  option: (key: string, worn: boolean, children: ReactNode) => ReactNode;
  onPick: (draft: Draft, told: Told) => void;
}) {
  const { colors } = useTheme();
  const [parts, setParts] = useState(1);
  const count = parts * PART;
  const more = count < titles.length;
  useEffect(() => {
    if (!more) return;
    const timer = setTimeout(() => setParts((now) => now + 1), 90);
    return () => clearTimeout(timer);
  }, [more, parts]);

  const emblem = Math.min(tile * 0.52, picture * 0.56);
  const badges = titles.filter((title) => title.badge);
  const tileOf = (title: TitleChoice) => {
    const worn = draft.title?.value === title.value;
    return option(
      title.value,
      worn,
      <OptionTile
        label={title.title}
        width={tile}
        height={picture}
        worn={worn}
        mythic={title.tier === 'MYTHIC'}
        onPress={() =>
          onPick(
            { ...draft, title: plain(title) },
            {
              title: title.title,
              detail: title.badge
                ? title.tier
                  ? `Badge ${TIER_LABELS[title.tier]}`
                  : 'Badge'
                : 'Un titre ouvert à tous',
              locked: false,
            },
          )
        }
      >
        {title.badge ? (
          <BadgeEmblem badge={title.badge} size={emblem} />
        ) : (
          <StarterEmblem code={title.value} size={emblem} />
        )}
      </OptionTile>,
    );
  };
  const shown = titles.slice(0, count);
  return (
    <Fragment>
      {option(
        'none',
        draft.title === null,
        <OptionTile
          label="Sans titre"
          width={tile}
          height={picture}
          worn={draft.title === null}
          onPress={() =>
            onPick({ ...draft, title: null }, { title: 'Sans titre', detail: '', locked: false })
          }
        >
          <Icon name="close" size={emblem * 0.6} color={colors['ink-muted']} />
        </OptionTile>,
      )}
      {shown.filter((title) => title.badge).map(tileOf)}
      {shown.some((title) => !title.badge) && badges.length > 0 ? (
        <Heading wide={wide} title="Pour tous" />
      ) : null}
      {shown.filter((title) => !title.badge).map(tileOf)}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Voir tous les badges à débloquer"
        onPress={() => router.push('/badges')}
        className="items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line px-2 active:bg-raised"
        style={{ width: tile, height: picture + NAME_HEIGHT + 4 }}
      >
        <Icon name="trophy" size={26} color={colors.brand} />
        <Text className="text-center font-body-semibold text-[13px] leading-4 text-ink">
          Plus de titres avec les badges
        </Text>
      </Pressable>
    </Fragment>
  );
}

const plain = ({ value, title, tier, family }: TitleChoice): CardTitle => ({
  value,
  title,
  tier,
  family,
});
