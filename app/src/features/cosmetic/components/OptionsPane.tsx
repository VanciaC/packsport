import { Sparkles } from 'lucide-react-native';
import { router } from 'expo-router';
import { Fragment, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';

import { BadgeEmblem, titleDetail, type Badge } from '@/features/badge';
import { CardSample } from '@/features/rating';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { COLOURS, crestOf } from '@/shared/theme/cardArt';
import {
  Icon,
  NATIVE_DRIVER,
  SideScroll,
  useDebouncedValue,
  useHoldTabSwipe,
  useReducedMotion,
  useToast,
} from '@/shared/ui';

import { useCardFavourites, useLikePiece } from '../api/useCardFavourites';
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
  titleGroups,
  unlockedBy,
  wearingSet,
  type CardTitle,
  type Category,
  type Draft,
  type TitleLevel,
} from '../model/editor';
import { isLiked } from '../model/favourites';
import { FavouriteOptions } from './FavouriteOptions';
import { NAME_HEIGHT, OptionTile } from './OptionTile';
import { StarterEmblem } from './StarterEmblem';
import { LikeButton } from './TileCorner';

/** An option touched: what the line above the options says of it. */
export type Told = {
  title: string;
  detail: string;
  locked: boolean;
  /** The badge's level, on a line of its own where there is room: the list says it too. */
  note?: string;
};

/** A title to choose, with the badge it comes from. */
export type TitleChoice = CardTitle & { badge: Badge | null };

export type Player = { name: string; value: string; photoUri: string | null };

const GAP = 10;
/** A tile on a phone, and at least on a wide window. */
const PHONE_TILE = 108;
const WIDE_TILE = 124;
/** At least, in the grid of a phone: three in a row on most. */
const PHONE_GRID_TILE = 100;
/** The titles come in by parts: a long list of emblems must not hold the opening of the tab. */
const PART = 14;

/**
 * The options of a category (#319), each the player's own card with that option on it: a strip to
 * swipe on a phone, a grid on a wide window or once the phone's sheet is open (#338). They come in from the side of the tab chosen.
 */
export function OptionsPane({
  category,
  draft,
  rewards,
  titles,
  level,
  player,
  wide,
  grid = wide,
  onPick,
  onTell,
}: {
  category: Category;
  draft: Draft;
  rewards: readonly CardReward[];
  titles: readonly TitleChoice[];
  level: TitleLevel | 'ALL';
  player: Player;
  wide: boolean;
  /** Several rows that scroll down, not one that scrolls sideways. */
  grid?: boolean;
  onPick: (draft: Draft, told: Told) => void;
  /** A locked option: how to get it. */
  onTell: (told: Told) => void;
}) {
  const reduced = useReducedMotion();
  const toast = useToast();
  const favourites = useCardFavourites(DEFAULT_SPORT);
  const like = useLikePiece(DEFAULT_SPORT);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolledFor = useRef<string | null>(null);
  const view = `${category}-${grid}`;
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

  const columns = Math.max(
    2,
    Math.floor((size.width + GAP) / ((wide ? WIDE_TILE : PHONE_GRID_TILE) + GAP)),
  );
  const tile = grid ? Math.floor((size.width - 1 - GAP * (columns - 1)) / columns) : PHONE_TILE;
  // Four pixels of borders around the picture and the name.
  const picture = grid ? Math.round(tile * 1.22) : Math.max(64, size.height - NAME_HEIGHT - 4);

  /** Brings the option on the card into sight when the category opens. */
  const reveal = (x: number, y: number) => {
    // The favourites open at their top: the cards I keep, before the pieces.
    if (category === 'FAVOURITES' || scrolledFor.current === view) return;
    scrolledFor.current = view;
    scroll.current?.scrollTo(
      grid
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
  const sample = (
    look: Draft['look'],
    dimmed: boolean,
    part: 'card' | 'rating' = 'card',
    title = shown.title,
  ) => (
    <CardSample
      look={look}
      badge={title && crestOf({ ...title, code: title.value })}
      face={{ ...player, title: title?.title ?? null }}
      part={part}
      width={tile - 4}
      height={picture}
      dimmed={dimmed}
    />
  );

  const piece = (reward: CardReward) => {
    const worn = isWorn(draft.look, reward);
    const liked = isLiked(favourites.data?.pieces ?? [], reward);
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
        about={reward.unlocked ? null : goal}
        // Offered on the piece just put on, kept in sight on the ones I like.
        corner={
          favourites.data && (worn || liked) ? (
            <LikeButton
              name={reward.title}
              liked={liked}
              onChange={(next) =>
                like.mutate(
                  { piece: { kind: reward.kind, code: reward.code }, liked: next },
                  { onError: () => toast('Ton cœur n’a pas été enregistré. Réessaie.', 'error') },
                )
              }
            />
          ) : undefined
        }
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
    if (category === 'FAVOURITES') {
      return (
        <FavouriteOptions
          draft={draft}
          rewards={rewards}
          titles={titles}
          tile={tile}
          picture={picture}
          option={option}
          sample={(kept) => sample(kept.look, false, 'card', kept.title)}
          piece={piece}
          heading={(title) => <Heading key={title} wide={grid} title={title} />}
          onPick={(kept) => onPick(kept, { title: 'Ta carte favorite', detail: '', locked: false })}
        />
      );
    }
    if (category === 'TITLE') {
      return (
        <Titles
          draft={draft}
          titles={titles}
          level={level}
          tile={tile}
          picture={picture}
          wide={grid}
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
            about={set.unlocked ? null : set.goal}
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
          <Heading wide={grid} title="Chiffre" />
          {ofKind('RATING_NUMBER').map(piece)}
          <Heading wide={grid} title="Forme" />
          {ofKind('RATING_SHAPE').map(piece)}
          <Heading wide={grid} title="Style" />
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
        {mythic.length > 0 ? <Heading wide={grid} title="Mythique" mythic /> : null}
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
            {grid ? (
              <ScrollView
                key={view}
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
                key={view}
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

/** The titles I can show by level, the rarest first (#326), then the ones open to everyone. */
function Titles({
  draft,
  titles,
  level,
  tile,
  picture,
  wide,
  option,
  onPick,
}: {
  draft: Draft;
  titles: readonly TitleChoice[];
  level: TitleLevel | 'ALL';
  tile: number;
  picture: number;
  wide: boolean;
  option: (key: string, worn: boolean, children: ReactNode) => ReactNode;
  onPick: (draft: Draft, told: Told) => void;
}) {
  const { colors } = useTheme();
  const [parts, setParts] = useState(1);
  const count = parts * PART;
  const groups = titleGroups(titles).filter((group) => level === 'ALL' || group.level === level);
  const more = count < titles.length;
  useEffect(() => {
    if (!more) return;
    const timer = setTimeout(() => setParts((now) => now + 1), 90);
    return () => clearTimeout(timer);
  }, [more, parts]);

  const emblem = Math.min(tile * 0.52, picture * 0.56);
  const tileOf = (title: TitleChoice) => {
    const worn = draft.title?.value === title.value;
    const why = title.badge ? unlockedBy(title.badge.reason) : 'Un titre ouvert à tous';
    return option(
      title.value,
      worn,
      <OptionTile
        label={title.title}
        width={tile}
        height={picture}
        worn={worn}
        mythic={title.tier === 'MYTHIC'}
        about={why}
        onPress={() =>
          onPick(
            { ...draft, title: plain(title) },
            {
              title: title.title,
              detail: why ?? '',
              note: title.badge ? titleDetail(title.tier) : undefined,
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
  // The first titles of the list, whichever level they are of.
  const shown = new Set(groups.flatMap((group) => group.titles).slice(0, count));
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
      {groups.map((group) => {
        const ready = group.titles.filter((title) => shown.has(title));
        return ready.length > 0 ? (
          <Fragment key={group.level}>
            <Heading wide={wide} title={group.label} mythic={group.level === 'MYTHIC'} />
            {ready.map(tileOf)}
          </Fragment>
        ) : null;
      })}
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
