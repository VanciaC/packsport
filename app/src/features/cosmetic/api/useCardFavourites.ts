import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import type { RewardKind } from '../model/cardRewards';
import type { Draft } from '../model/editor';
import { isLiked, type Favourites, type LikedPiece } from '../model/favourites';
import { cosmeticKeys, filledLook } from './useCardRewards';

/** US-67 (#320): the cards I keep and the pieces I like, on my account. */
export function useCardFavourites(sportCode: string) {
  return useQuery({
    queryKey: cosmeticKeys.favourites(sportCode),
    queryFn: async (): Promise<Favourites> => {
      const { data, response } = await api.GET('/api/me/card-favourites/{sportCode}', {
        params: { path: { sportCode } },
      });
      if (!data) throw new Error(`Card favourites failed: ${response.status}`);
      return {
        cards: (data.cards ?? []).map(({ id, look, titleCode }) => ({
          id: id ?? '',
          look: filledLook(look),
          titleCode: titleCode ?? null,
        })),
        pieces: (data.pieces ?? []).map(({ kind, code }) => ({
          kind: (kind ?? 'FRAME') as RewardKind,
          code: code ?? '',
        })),
      };
    },
  });
}

/** Keeps the card I am composing, saved as my card or not. */
export function useKeepCard(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ look, title }: Draft) => {
      const { response } = await api.POST('/api/me/card-favourites/{sportCode}/cards', {
        params: { path: { sportCode } },
        body: { look, titleCode: title?.value },
      });
      if (!response.ok) throw new Error(`Keeping the card failed: ${response.status}`);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: cosmeticKeys.favourites(sportCode) }),
  });
}

export function useRemoveFavouriteCard(sportCode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cardId: string) => {
      const { response } = await api.DELETE('/api/me/card-favourites/{sportCode}/cards/{cardId}', {
        params: { path: { sportCode, cardId } },
      });
      if (!response.ok) throw new Error(`Removing the card failed: ${response.status}`);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: cosmeticKeys.favourites(sportCode) }),
  });
}

/** Likes a piece, or no longer: the heart fills at once, and empties again if it fails. */
export function useLikePiece(sportCode: string) {
  const queryClient = useQueryClient();
  const key = cosmeticKeys.favourites(sportCode);
  return useMutation({
    // One after the other: two quick taps on a heart must end as the last one.
    scope: { id: 'liked-piece' },
    mutationFn: async ({ piece, liked }: { piece: LikedPiece; liked: boolean }) => {
      const params = { path: { sportCode, kind: piece.kind, code: piece.code } };
      const path = '/api/me/card-favourites/{sportCode}/pieces/{kind}/{code}';
      const { response } = liked
        ? await api.PUT(path, { params })
        : await api.DELETE(path, { params });
      if (!response.ok) throw new Error(`Liking the piece failed: ${response.status}`);
    },
    onMutate: async ({ piece, liked }) => {
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<Favourites>(
        key,
        (now) =>
          now && {
            ...now,
            pieces: [
              ...(liked && !isLiked(now.pieces, piece) ? [piece] : []),
              ...now.pieces.filter(
                (each) => liked || each.kind !== piece.kind || each.code !== piece.code,
              ),
            ],
          },
      );
    },
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
