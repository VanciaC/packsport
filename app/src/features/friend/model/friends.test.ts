import { friendStatusOf, metText, nowFriendsText, pickableFriends } from './friends';

describe('friendStatusOf', () => {
  const lists = {
    friends: [{ playerId: 'bob' }],
    incoming: [{ playerId: 'hugo' }],
    outgoing: [{ playerId: 'ines' }],
  };

  it('reads where the player stands with someone', () => {
    expect(friendStatusOf(lists, 'bob')).toBe('FRIEND');
    expect(friendStatusOf(lists, 'hugo')).toBe('INCOMING');
    expect(friendStatusOf(lists, 'ines')).toBe('REQUESTED');
    expect(friendStatusOf(lists, 'zoe')).toBe('NONE');
  });

  it('knows nobody before the lists load', () => {
    expect(friendStatusOf(undefined, 'bob')).toBe('NONE');
  });
});

describe('pickableFriends', () => {
  const friends = [
    { playerId: '1', displayName: 'Élodie', handle: 'Elo#K7Q' },
    { playerId: '2', displayName: 'Bob', handle: 'Bob#A1B' },
    { playerId: '3', displayName: 'Chloé', handle: 'Chloe#Z9Z' },
  ];

  it('offers every friend by name for an empty query', () => {
    expect(pickableFriends(friends, '').map((friend) => friend.displayName)).toEqual([
      'Bob',
      'Chloé',
      'Élodie',
    ]);
  });

  it('finds a name without its accents, or a handle', () => {
    expect(pickableFriends(friends, 'elo').map((friend) => friend.playerId)).toEqual(['1']);
    expect(pickableFriends(friends, 'z9').map((friend) => friend.playerId)).toEqual(['3']);
  });

  it('leaves out the ones already in or invited', () => {
    expect(pickableFriends(friends, '', new Set(['2'])).map((friend) => friend.playerId)).toEqual([
      '3',
      '1',
    ]);
  });
});

describe('nowFriendsText (#357)', () => {
  it('names the new friend and agrees with their sex', () => {
    expect(nowFriendsText('Léa', 'WOMAN')).toEqual({
      title: 'Nouvelle amie !',
      message:
        'Vous êtes maintenant amis avec Léa. Tu peux l’ajouter directement à tes matchs et à tes équipes, et suivre sa carte.',
    });
    expect(nowFriendsText('Hugo', 'MAN').title).toBe('Nouvel ami !');
  });

  it('without a name yet', () => {
    expect(nowFriendsText(undefined, 'WOMAN').message).toContain('amis avec cette joueuse.');
    expect(nowFriendsText('  ').message).toContain('amis avec ce joueur.');
  });
});

describe('metText (#358)', () => {
  it('says how the player was met', () => {
    expect(metText({ together: 3, against: 0 })).toBe('3 matchs ensemble');
    expect(metText({ together: 1 })).toBe('1 match ensemble');
    expect(metText({ against: 2, sex: 'WOMAN' })).toBe('Affrontée 2 fois');
    expect(metText({ together: 9, against: 13, sex: 'MAN' })).toBe('9 avec toi · 13 contre');
  });
});
