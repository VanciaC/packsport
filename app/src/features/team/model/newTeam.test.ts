import {
  addInvitee,
  createLabel,
  inviteeKey,
  inviteeLabel,
  pickedFriendIds,
  removeInvitee,
  type Invitee,
} from './newTeam';

const zizou: Invitee = { kind: 'friend', playerId: 'p1', name: 'Zizou' };

describe('addInvitee', () => {
  it('adds at the end', () => {
    expect(addInvitee([zizou], { kind: 'guest', name: 'Tonton' })).toEqual([
      zizou,
      { kind: 'guest', name: 'Tonton' },
    ]);
  });

  it('keeps a friend once', () => {
    expect(addInvitee([zizou], { ...zizou })).toEqual([zizou]);
  });

  it('keeps a guest once, case, accents and spaces aside', () => {
    const list = addInvitee([], { kind: 'guest', name: '  Hélène  Dupont ' });
    expect(list).toEqual([{ kind: 'guest', name: 'Hélène Dupont' }]);
    expect(addInvitee(list, { kind: 'guest', name: 'helene dupont' })).toHaveLength(1);
  });

  it('keeps a handle once, case aside', () => {
    const list = addInvitee([], { kind: 'handle', handle: 'Hugo#K7Q' });
    expect(addInvitee(list, { kind: 'handle', handle: ' hugo#k7q ' })).toHaveLength(1);
  });

  it('ignores a blank name or handle', () => {
    expect(addInvitee([], { kind: 'guest', name: '   ' })).toEqual([]);
    expect(addInvitee([], { kind: 'handle', handle: '' })).toEqual([]);
  });
});

describe('removeInvitee', () => {
  it('takes out the one with this key', () => {
    const tonton: Invitee = { kind: 'guest', name: 'Tonton' };
    expect(removeInvitee([zizou, tonton], inviteeKey(zizou))).toEqual([tonton]);
  });
});

describe('pickedFriendIds', () => {
  it('lists the friends only', () => {
    expect(pickedFriendIds([zizou, { kind: 'guest', name: 'Tonton' }])).toEqual(new Set(['p1']));
  });
});

describe('inviteeLabel', () => {
  it('says a guest joins at once', () => {
    expect(inviteeLabel({ kind: 'guest', name: 'Tonton' }).detail).toContain('tout de suite');
  });
});

describe('createLabel', () => {
  it('says what the button does', () => {
    expect(createLabel([])).toBe('Créer l’équipe');
    expect(createLabel([zizou])).toBe('Créer l’équipe et inviter 1 joueur');
    expect(
      createLabel([
        zizou,
        { kind: 'handle', handle: 'Hugo#K7Q' },
        { kind: 'guest', name: 'Tonton' },
      ]),
    ).toBe('Créer l’équipe et inviter 2 joueurs, ajouter 1 invité');
  });
});
