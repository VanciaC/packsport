import { DEFAULT_SETTINGS } from '@/shared/theme/cardArt';

import type { CardReward, MyCardLook, RewardKind } from './cardRewards';
import type { CardTitle } from './editor';
import { favouriteDraft, isLiked, keptAs, likedGroups, type FavouriteCard } from './favourites';

const look = (frame: string): MyCardLook => ({
  background: 'CLASSIC',
  frame,
  accent: 'CLASSIC',
  aura: 'CLASSIC',
  ratingShape: 'CLASSIC',
  ratingStyle: 'CLASSIC',
  ratingNumber: 'CLASSIC',
  settings: DEFAULT_SETTINGS,
});
const wall: CardTitle = { value: 'WALL', title: 'Le mur', tier: null, family: null };
const card = (frame: string, titleCode: string | null): FavouriteCard => ({
  id: `${frame}-${titleCode}`,
  look: look(frame),
  titleCode,
});
const reward = (kind: RewardKind, code: string) => ({ kind, code }) as CardReward;

describe('my favourite cards', () => {
  it('come back with their title, or without it once lost', () => {
    expect(favouriteDraft(card('GOLD', 'WALL'), [wall])).toEqual({
      look: look('GOLD'),
      title: wall,
    });
    expect(favouriteDraft(card('GOLD', 'badge:LOST'), [wall]).title).toBeNull();
  });

  it('know the card I am composing: its look and its title', () => {
    const cards = [card('SILVER', 'WALL'), card('GOLD', 'WALL')];
    expect(keptAs({ look: look('GOLD'), title: wall }, cards, [wall])?.id).toBe('GOLD-WALL');
    expect(keptAs({ look: look('GOLD'), title: null }, cards, [wall])).toBeNull();
  });
});

describe('the pieces I like', () => {
  it('are told apart by their kind: a code is only unique within it', () => {
    const pieces = [{ kind: 'FRAME' as const, code: 'CLASSIC' }];
    expect(isLiked(pieces, reward('FRAME', 'CLASSIC'))).toBe(true);
    expect(isLiked(pieces, reward('AURA', 'CLASSIC'))).toBe(false);
  });

  it('are shown kind by kind, in the order of the tabs', () => {
    const rewards = [reward('AURA', 'TEAM'), reward('FRAME', 'GOLD'), reward('FRAME', 'SILVER')];
    const groups = likedGroups(
      [
        { kind: 'AURA', code: 'TEAM' },
        { kind: 'FRAME', code: 'SILVER' },
        { kind: 'FRAME', code: 'GONE' },
      ],
      rewards,
    );
    expect(groups.map(({ label, rewards: liked }) => [label, liked.map((r) => r.code)])).toEqual([
      ['Cadres', ['SILVER']],
      ['Auras', ['TEAM']],
    ]);
  });
});
