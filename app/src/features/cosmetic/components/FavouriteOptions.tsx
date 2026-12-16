import { useState, type ReactNode } from 'react';
import { Pressable, Text } from 'react-native';

import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Button, Dialog, Icon, useToast } from '@/shared/ui';

import { useCardFavourites, useKeepCard, useRemoveFavouriteCard } from '../api/useCardFavourites';
import type { CardReward } from '../model/cardRewards';
import type { CardTitle, Draft } from '../model/editor';
import { favouriteDraft, FAVOURITES_MAX, keptAs, likedGroups } from '../model/favourites';
import { NAME_HEIGHT, OptionTile } from './OptionTile';
import { RemoveButton } from './TileCorner';

const SORRY = 'Tes favoris n’ont pas pu être enregistrés. Réessaie.';

/**
 * The favourites tab (US-67, #320): the cards I keep, one tap away, then the pieces I like. The
 * first tile keeps the card I am composing; what a favourite shows is put on it like any option.
 */
export function FavouriteOptions({
  draft,
  rewards,
  titles,
  tile,
  picture,
  option,
  sample,
  piece,
  heading,
  onPick,
}: {
  draft: Draft;
  rewards: readonly CardReward[];
  titles: readonly CardTitle[];
  tile: number;
  picture: number;
  option: (key: string, worn: boolean, children: ReactNode) => ReactNode;
  /** A picture of my card as that draft. */
  sample: (draft: Draft) => ReactNode;
  piece: (reward: CardReward) => ReactNode;
  heading: (title: string) => ReactNode;
  onPick: (draft: Draft) => void;
}) {
  const { colors } = useTheme();
  const toast = useToast();
  const { data } = useCardFavourites(DEFAULT_SPORT);
  const keep = useKeepCard(DEFAULT_SPORT);
  const remove = useRemoveFavouriteCard(DEFAULT_SPORT);
  const [leaving, setLeaving] = useState<string | null>(null);
  const cards = data?.cards ?? [];
  const kept = keptAs(draft, cards, titles);
  const full = cards.length >= FAVOURITES_MAX;
  const disabled = !data || kept !== null || full || keep.isPending;

  return (
    <>
      {heading(`Mes cartes ${cards.length}/${FAVOURITES_MAX}`)}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() =>
          keep.mutate(draft, {
            onSuccess: () => toast('Carte gardée dans tes favoris.'),
            onError: () => toast(SORRY, 'error'),
          })
        }
        className="items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line px-2 active:bg-raised"
        style={{ width: tile, height: picture + NAME_HEIGHT + 4 }}
      >
        <Icon
          name={kept ? 'check' : 'heart'}
          size={26}
          color={disabled ? colors['ink-muted'] : colors.brand}
        />
        <Text
          className={`text-center font-body-semibold text-[13px] leading-4 ${disabled ? 'text-ink-muted' : 'text-ink'}`}
        >
          {kept
            ? 'Cette carte est dans tes favoris'
            : full
              ? 'Retire une carte pour garder celle-ci'
              : 'Garder la carte affichée'}
        </Text>
      </Pressable>
      {cards.map((card, index) => {
        const worn = card.id === kept?.id;
        const composed = favouriteDraft(card, titles);
        return option(
          card.id,
          worn,
          <OptionTile
            label={composed.title?.title ?? 'Sans titre'}
            spoken={`Carte ${index + 1}, ${composed.title?.title ?? 'sans titre'}`}
            width={tile}
            height={picture}
            worn={worn}
            corner={<RemoveButton onPress={() => setLeaving(card.id)} />}
            onPress={() => onPick(composed)}
          >
            {sample(composed)}
          </OptionTile>,
        );
      })}
      {likedGroups(data?.pieces ?? [], rewards).map((group) => [
        heading(group.label),
        group.rewards.map(piece),
      ])}
      <Dialog
        visible={leaving !== null}
        title="Retirer cette carte ?"
        message="Elle ne sera plus dans tes favoris. Ta carte actuelle ne change pas."
        onClose={() => setLeaving(null)}
      >
        <Button label="Annuler" variant="secondary" size="sm" onPress={() => setLeaving(null)} />
        <Button
          label="Retirer"
          size="sm"
          loading={remove.isPending}
          onPress={() => {
            if (leaving === null) return;
            remove.mutate(leaving, {
              onError: () => toast(SORRY, 'error'),
              onSettled: () => setLeaving(null),
            });
          }}
        />
      </Dialog>
    </>
  );
}
