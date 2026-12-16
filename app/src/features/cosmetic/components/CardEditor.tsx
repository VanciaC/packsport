import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardSample, formatRating, PackCard, useCardsPaused } from '@/features/rating';
import type { components } from '@/shared/api/schema';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { cardArt, cardBox, crestOf } from '@/shared/theme/cardArt';
import { BackButton, Button, Icon, NATIVE_DRIVER, useReducedMotion, useToast } from '@/shared/ui';

import { useCardDraft } from '../api/useCardDraft';
import { useChangeCardTitle } from '../api/useChangeCardTitle';
import { useChangeCardLook } from '../api/useCardRewards';
import type { CardReward, CardSettings } from '../model/cardRewards';
import {
  CATEGORIES,
  isMythicPiece,
  KINDS_OF,
  mythicSets,
  surprise,
  type Category,
  type Draft,
  type TitleLevel,
} from '../model/editor';
import { CategoryTabs } from './CategoryTabs';
import { EditorSheet } from './EditorSheet';
import { EditorTools, type EditorTool } from './EditorTools';
import { LeaveDialog, useLeaveGuard } from './LeaveGuard';
import { OptionsPane, type Player, type TitleChoice, type Told } from './OptionsPane';
import { PieceSettings } from './PieceSettings';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/** What a category does, said until an option of it is touched. */
const HINTS: Record<Category, Told> = {
  FAVOURITES: {
    title: 'Mes favoris',
    detail: 'Garde tes cartes. Le cœur d’une pièce la range ici',
    locked: false,
  },
  FRAME: { title: 'Le cadre', detail: 'La forme de ta carte', locked: false },
  BACKGROUND: { title: 'Le fond', detail: 'Ce qu’on voit derrière toi', locked: false },
  AURA: { title: 'L’aura', detail: 'La lumière autour de ta carte', locked: false },
  ACCENT: {
    title: 'La couleur',
    detail: 'Elle teinte le fond, la note et le titre. Le cadre aussi, si tu veux',
    locked: false,
  },
  RATING: {
    title: 'La note',
    detail: 'Sa place sur la carte, son chiffre, sa forme',
    locked: false,
  },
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
 * the thumb, which opens over the whole page to see them all (#338); on a wide window they stand side by side. A tap puts an option on the card and
 * everything can be undone; "Enregistrer" makes it my card, for everyone (#326).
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
  const [category, setCategory] = useState<Category>('FRAME');
  const [level, setLevel] = useState<TitleLevel | 'ALL'>('ALL');
  const [told, setTold] = useState<Told | null>(null);
  const changeLook = useChangeCardLook(DEFAULT_SPORT);
  const changeTitle = useChangeCardTitle(DEFAULT_SPORT);
  const { draft, change, canUndo, dirty, saving, save, discard } = useCardDraft(start, {
    look: (look) => changeLook.mutateAsync(look),
    title: (title) => changeTitle.mutateAsync(title?.value ?? null),
  });
  const guard = useLeaveGuard(dirty);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useCardsPaused();
  // On a phone: the height of the page, and whether the options hide all the rest of it.
  const [room, setRoom] = useState(0);
  const [open, setOpen] = useState(false);
  const [covered, setCovered] = useState(false);
  const saveCard = async () => {
    const done = await save();
    if (done) toast('Ta carte est enregistrée.');
    else toast(SORRY, 'error');
    return done;
  };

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
  const tools: EditorTool[] = [
    {
      icon: 'undo',
      label: 'Annuler',
      spoken: 'Annuler le dernier changement',
      disabled: !canUndo,
      onPress: () => {
        change({ type: 'undo' });
        setTold(null);
      },
    },
    {
      icon: 'shuffle',
      label: 'Surprends-moi',
      onPress: () => {
        change({ type: 'set', draft: surprise(draft, rewards, titles.map(plainTitle)) });
        setTold({ title: 'Surprise !', detail: 'Une carte tirée de ce que tu as', locked: false });
      },
    },
    // On my screen only: the others see my card move. Nothing to stop with reduced motion.
    ...(reduced
      ? []
      : [
          {
            icon: paused ? ('play' as const) : ('pause' as const),
            label: paused ? 'Animer' : 'Pause',
            spoken: paused ? 'Animer les cartes' : 'Mettre les cartes en pause',
            onPress: () => setPaused(!paused),
          },
        ]),
  ];
  const saveButton = (
    <Button
      label="Enregistrer"
      size="sm"
      disabled={!dirty}
      loading={saving}
      onPress={() => void saveCard()}
    />
  );
  const settings = (
    <PieceSettings
      category={category}
      look={draft.look}
      titles={titles}
      level={level}
      onLevel={setLevel}
      onChange={settle}
    />
  );
  const player: Player = {
    name: card.displayName ?? '',
    value: formatRating(card.overallValue),
    photoUri: apiUrl(card.photoUrl) ?? null,
  };
  const pane = (grid: boolean) => (
    <OptionsPane
      category={category}
      draft={draft}
      rewards={rewards}
      titles={titles}
      level={level}
      player={player}
      wide={wide}
      grid={grid}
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
  const line = <TellLine told={told ?? HINTS[category]} wide={wide} />;

  const leaving = (
    <LeaveDialog guard={guard} saving={saving} onSave={saveCard} onDiscard={discard} />
  );

  if (wide) {
    return (
      <View className="min-h-0 flex-1 flex-row gap-10">
        <View className="min-h-0 min-w-0 flex-1 gap-3">
          <LiveCard card={card} draft={draft} />
          <EditorTools tools={tools} wide />
        </View>
        <View className="min-h-0 w-[54%] max-w-[600px] gap-3">
          <View className="flex-row items-center gap-3">
            <BackButton onPress={guard.onBack} />
            <View className="min-w-0 flex-1">
              <Heading />
            </View>
            {saveButton}
          </View>
          <View className="rounded-[20px] border border-line bg-surface p-1">{tabs}</View>
          {line}
          {settings}
          {pane(true)}
        </View>
        {leaving}
      </View>
    );
  }
  const sheet = (room > LOW_WINDOW ? SHEET : LOW_SHEET) + insets.bottom;
  return (
    <View
      className="min-h-0 flex-1 overflow-hidden"
      onLayout={(event) => setRoom(event.nativeEvent.layout.height)}
    >
      {/* Behind the open sheet nothing moves, takes the focus or is read out. */}
      <View
        className="min-h-0 flex-1"
        style={{ paddingBottom: sheet, display: covered ? 'none' : 'flex' }}
      >
        <View className="min-h-0 flex-1 px-4 pb-2 pt-3">
          <LiveCard card={card} draft={draft} beside={44} />
        </View>
        <View className="absolute left-3 top-3">
          <BackButton onPress={guard.onBack} />
        </View>
        <View className="absolute right-3 top-3">
          <EditorTools tools={tools} wide={false} />
        </View>
      </View>
      {room > 0 ? (
        <EditorSheet room={room} height={sheet} open={open} onOpen={setOpen} onCover={setCovered}>
          {(spread) => (
            <View
              className="min-h-0 flex-1 gap-1.5"
              style={{ paddingBottom: spread ? 0 : insets.bottom + 12 }}
            >
              {tabs}
              <View className="flex-row items-center gap-3 px-4">
                {spread ? (
                  <CardPeek draft={draft} player={player} onPress={() => setOpen(false)} />
                ) : null}
                <View className="min-w-0 flex-1">{line}</View>
                {saveButton}
              </View>
              <View className="px-4">{settings}</View>
              <View className={`min-h-0 flex-1 ${spread ? 'px-4 pt-1' : ''}`}>{pane(spread)}</View>
            </View>
          )}
        </EditorSheet>
      ) : null}
      {leaving}
    </View>
  );
}

/** The options' part of a phone, the same for every category: the card never changes size. */
const SHEET = 380;
/** In a low window, it leaves a little more to the card. */
const LOW_SHEET = 348;
const LOW_WINDOW = 700;

/** My card in small while the options hide it (#338): what I pick still shows. Tapped, it is back. */
function CardPeek({
  draft: { look, title },
  player,
  onPress,
}: {
  draft: Draft;
  player: Player;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Revenir à ma carte"
      onPress={onPress}
      className="overflow-hidden rounded-xl bg-canvas active:opacity-70"
    >
      <CardSample
        look={look}
        badge={title && crestOf({ ...title, code: title.value })}
        face={{ ...player, title: title?.title ?? null }}
        width={52}
        height={74}
      />
    </Pressable>
  );
}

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
    look.ratingNumber,
    look.settings.frameDyed,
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
        // Hidden behind the options: it keeps its size for when it is back.
        if (w > 0 && h > 0) setRoom({ width: w, height: h });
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
function TellLine({ told, wide }: { told: Told; wide: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      className={`${wide ? 'h-[60px]' : 'h-[74px]'} flex-row items-center gap-2.5`}
      accessible
      accessibilityLabel={[told.title, told.note, told.detail].filter(Boolean).join('. ')}
    >
      {told.locked ? <Icon name="target" size={20} color={colors.brand} /> : null}
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="font-display-bold text-lg uppercase leading-[22px] tracking-wide text-ink"
        >
          {told.title}
        </Text>
        {wide && told.note ? (
          <Text numberOfLines={1} className="font-body text-[13px] leading-[17px] text-ink-muted">
            {told.note}
          </Text>
        ) : null}
        {told.detail ? (
          <Text
            numberOfLines={wide ? 2 : 3}
            className="font-body text-[13px] leading-[17px] text-ink-muted"
          >
            {told.detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
