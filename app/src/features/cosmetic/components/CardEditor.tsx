import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatRating, PackCard } from '@/features/rating';
import type { components } from '@/shared/api/schema';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { cardArt, cardBox, crestOf } from '@/shared/theme/cardArt';
import {
  BackButton,
  Icon,
  NATIVE_DRIVER,
  usePressScale,
  useReducedMotion,
  useToast,
  type IconName,
} from '@/shared/ui';

import { useAutosave } from '../api/useAutosave';
import { useChangeCardTitle } from '../api/useChangeCardTitle';
import { useChangeCardLook } from '../api/useCardRewards';
import type { CardReward, CardSettings } from '../model/cardRewards';
import {
  CATEGORIES,
  history,
  isMythicPiece,
  KINDS_OF,
  mythicSets,
  startHistory,
  surprise,
  type Category,
  type Draft,
} from '../model/editor';
import { CategoryTabs } from './CategoryTabs';
import { OptionsPane, type TitleChoice, type Told } from './OptionsPane';
import { PieceSettings } from './PieceSettings';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/** What a category does, said until an option of it is touched. */
const HINTS: Record<Category, Told> = {
  FRAME: { title: 'Le cadre', detail: 'La forme de ta carte', locked: false },
  BACKGROUND: { title: 'Le fond', detail: 'Ce qu’on voit derrière toi', locked: false },
  AURA: { title: 'L’aura', detail: 'La lumière autour de ta carte', locked: false },
  ACCENT: {
    title: 'La couleur',
    detail: 'Elle teinte le fond, la note et le titre. Le cadre garde son métal',
    locked: false,
  },
  RATING: { title: 'La note', detail: 'Elle prend la couleur de ta carte', locked: false },
  TITLE: { title: 'Le titre', detail: 'Parmi les badges que tu as obtenus', locked: false },
  MYTHIC: {
    title: 'Collection mythique',
    detail: 'Un exploit débloque le cadre, le fond et l’aura',
    locked: false,
  },
};

const SORRY = 'Ta carte n’a pas pu être enregistrée. Réessaie.';

/**
 * "Compose ta carte" (US-66, #319): the card always in sight, moving, and one category of pieces
 * at a time. On a phone the card is on top and the options are a strip under it, within reach of
 * the thumb; on a wide window they stand side by side. A tap puts an option on the card, saved a
 * moment later: there is nothing to confirm, and everything can be undone.
 */
export function CardEditor({
  card,
  start,
  rewards,
  titles,
  wide,
}: {
  /** My card as the API sends it: its texts. Its look and title come from what I compose. */
  card: PlayerCard;
  start: Draft;
  rewards: readonly CardReward[];
  titles: readonly TitleChoice[];
  wide: boolean;
}) {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [state, change] = useReducer(history, start, startHistory);
  const [category, setCategory] = useState<Category>('FRAME');
  const [told, setTold] = useState<Told | null>(null);
  const draft = state.now;
  const changeLook = useChangeCardLook(DEFAULT_SPORT);
  const changeTitle = useChangeCardTitle(DEFAULT_SPORT);

  const backTo = (saved: Draft) => {
    change({ type: 'reset', draft: saved });
    setTold(null);
    toast(SORRY, 'error');
  };

  useAutosave(
    draft.look,
    (look) => changeLook.mutateAsync(look),
    (look) => backTo({ ...draft, look }),
  );
  useAutosave(
    draft.title,
    (title) => changeTitle.mutateAsync(title?.value ?? null),
    (title) => backTo({ ...draft, title }),
  );

  const news = new Set(
    CATEGORIES.filter(({ value }) =>
      value === 'MYTHIC'
        ? mythicSets(rewards).some((set) => set.isNew)
        : rewards.some(
            (reward) =>
              reward.isNew && KINDS_OF[value].includes(reward.kind) && !isMythicPiece(reward),
          ),
    ).map(({ value }) => value),
  );
  const settle = (settings: Partial<CardSettings>, merge?: string) =>
    change({
      type: 'set',
      merge,
      draft: {
        ...draft,
        look: { ...draft.look, settings: { ...draft.look.settings, ...settings } },
      },
    });
  const { animated } = draft.look.settings;

  const undo = (
    <Tool
      icon="undo"
      label="Annuler"
      wide={wide}
      disabled={state.past.length === 0}
      onPress={() => {
        change({ type: 'undo' });
        setTold(null);
      }}
    />
  );
  const motion = (
    <Tool
      icon={animated ? 'pause' : 'play'}
      label={animated ? 'Pause' : 'Animer'}
      spoken={animated ? 'Arrêter les animations de ma carte' : 'Animer ma carte'}
      wide={wide}
      onPress={() => settle({ animated: !animated })}
    />
  );
  const dice = (
    <Tool
      icon="shuffle"
      label="Surprends-moi"
      wide={wide}
      strong
      onPress={() => {
        change({ type: 'set', draft: surprise(draft, rewards, titles.map(plainTitle)) });
        setTold({ title: 'Surprise !', detail: 'Une carte tirée de ce que tu as', locked: false });
      }}
    />
  );
  const settings = <PieceSettings category={category} look={draft.look} onChange={settle} />;
  const pane = (
    <OptionsPane
      category={category}
      draft={draft}
      rewards={rewards}
      titles={titles}
      player={{
        name: card.displayName ?? '',
        value: formatRating(card.overallValue),
        photoUri: apiUrl(card.photoUrl) ?? null,
      }}
      wide={wide}
      onPick={(next, what) => {
        change({ type: 'set', draft: next });
        setTold(what);
      }}
      onTell={setTold}
    />
  );
  const tabs = (
    <CategoryTabs
      value={category}
      news={news}
      onChange={(next) => {
        setCategory(next);
        setTold(null);
      }}
    />
  );
  const line = <TellLine told={told ?? HINTS[category]} />;

  if (wide) {
    return (
      <View className="min-h-0 flex-1 flex-row gap-10">
        <View className="min-h-0 min-w-0 flex-1 gap-3">
          <LiveCard card={card} draft={draft} />
          <View className="flex-row items-center justify-center gap-3">
            {undo}
            {dice}
            {motion}
          </View>
        </View>
        <View className="min-h-0 w-[54%] max-w-[600px] gap-3">
          <View className="flex-row items-center gap-3">
            <BackButton fallback="/card" />
            <Heading />
          </View>
          <View className="rounded-[20px] border border-line bg-surface p-1">{tabs}</View>
          {line}
          {settings}
          {pane}
        </View>
      </View>
    );
  }
  return (
    <View className="min-h-0 flex-1">
      <View className="min-h-0 flex-1 px-4 pb-2 pt-3">
        <LiveCard card={card} draft={draft} beside={44} />
      </View>
      <View className="absolute left-3 top-3">
        <BackButton fallback="/card" />
      </View>
      <View className="absolute right-3 top-3 gap-2.5">
        {undo}
        {motion}
        {dice}
      </View>
      <View
        className="gap-1.5 rounded-t-3xl border-t border-line bg-surface pt-2"
        style={{ height: SHEET + insets.bottom, paddingBottom: insets.bottom + 12 }}
      >
        {tabs}
        <View className="px-4">{line}</View>
        <View className="px-4">{settings}</View>
        {pane}
      </View>
    </View>
  );
}

/** The options' part of a phone, the same for every category: the card never changes size. */
const SHEET = 322;

const plainTitle = ({ value, title, tier, family }: TitleChoice) => ({
  value,
  title,
  tier,
  family,
});

function Heading() {
  return (
    <Text
      accessibilityRole="header"
      className="font-display text-[32px] uppercase leading-9 text-ink"
    >
      Compose ta carte
    </Text>
  );
}

/** The width of a card without its decorations, in its world: all outlines share it. */
const WRITTEN = 350;

/** My card with what I compose on it, as large as its room allows, whatever its outline. */
function LiveCard({
  card,
  draft,
  beside = 0,
}: {
  card: PlayerCard;
  draft: Draft;
  /** The room the buttons take on each side of it, in px. */
  beside?: number;
}) {
  const reduced = useReducedMotion();
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const { look, title } = draft;
  const box = cardBox(cardArt(look, title && crestOf({ ...title, code: title.value })));
  const width = Math.floor(
    Math.min(
      room.width,
      (room.height * box.width) / box.height,
      // Its decorations may pass under the buttons, what is written on it may not.
      ((room.width - 2 * beside) * box.width) / WRITTEN,
    ),
  );

  // The card gives a little under each new piece, as if it had just been put on it.
  const [press] = useState(() => new Animated.Value(1));
  const pieces = JSON.stringify([
    look.frame,
    look.background,
    look.aura,
    look.accent,
    look.ratingShape,
    look.ratingStyle,
    title?.value,
  ]);
  const [before, setBefore] = useState(pieces);
  const [bumps, setBumps] = useState(0);
  if (before !== pieces) {
    setBefore(pieces);
    setBumps(bumps + 1);
  }
  useEffect(() => {
    if (bumps === 0 || reduced) return;
    press.setValue(0.955);
    Animated.spring(press, {
      toValue: 1,
      speed: 10,
      bounciness: 12,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [bumps, reduced, press]);

  return (
    <View
      className="min-h-0 flex-1 items-center justify-center"
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setRoom({ width: w, height: h });
      }}
    >
      {width > 0 ? (
        <Animated.View style={{ width, transform: [{ scale: press }] }}>
          <PackCard
            width={width}
            card={{
              ...card,
              look,
              atout: title?.title,
              atoutCode: title?.value,
              atoutTier: title?.tier ?? undefined,
              atoutFamily: title?.family ?? undefined,
            }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** What was just touched, or what the category is for. A locked piece says how to get it. */
function TellLine({ told }: { told: Told }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      className="h-11 flex-row items-center gap-2.5"
      accessible
      accessibilityLabel={`${told.title}. ${told.detail}`}
    >
      {told.locked ? <Icon name="target" size={20} color={colors.brand} /> : null}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="font-display-bold text-lg uppercase leading-[22px] tracking-wide text-ink"
        >
          {told.title}
        </Text>
        {told.detail ? (
          <Text numberOfLines={2} className="font-body text-[13px] leading-[17px] text-ink-muted">
            {told.detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** A tool of the editor: a round button over the card on a phone, with its name on a wide window. */
function Tool({
  icon,
  label,
  spoken = label,
  wide,
  strong = false,
  disabled = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  spoken?: string;
  wide: boolean;
  strong?: boolean;
  disabled?: boolean;
  onPress: () => void;
}): ReactNode {
  const { colors } = useTheme();
  const press = usePressScale(0.9);
  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        className={`h-11 flex-row items-center justify-center gap-2 rounded-full ${wide ? 'px-5' : 'w-11'} ${
          strong ? 'bg-brand' : 'border border-line bg-surface'
        } ${disabled ? 'opacity-40' : ''}`}
      >
        <Icon
          name={icon}
          size={20}
          strokeWidth={2.2}
          color={strong ? colors['on-brand'] : colors.ink}
        />
        {wide ? (
          <Text className={`font-body-semibold text-sm ${strong ? 'text-on-brand' : 'text-ink'}`}>
            {label}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
