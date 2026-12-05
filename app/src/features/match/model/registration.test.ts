import { invitationText, needsInvitation } from './registration';

const context = {
  meId: 'me',
  friendIds: new Set(['ami']),
  teamMemberIds: new Set(['coequipier']),
};
const player = (id: string, guest = false) => ({ id, displayName: id, guest });

describe('needsInvitation', () => {
  it('registers me, my friends, the members of the side’s team and the guests', () => {
    expect(needsInvitation(player('me'), context)).toBe(false);
    expect(needsInvitation(player('ami'), context)).toBe(false);
    expect(needsInvitation(player('coequipier'), context)).toBe(false);
    expect(needsInvitation(player('invite', true), context)).toBe(false);
  });

  it('asks any other player of the app first', () => {
    expect(needsInvitation(player('inconnu'), context)).toBe(true);
  });
});

describe('invitationText', () => {
  it('says nothing when nobody is invited', () => {
    expect(invitationText([])).toBeNull();
  });

  it('agrees with one or several players', () => {
    expect(invitationText(['Hugo'])).toMatch(
      /^Hugo recevra une invitation .* n’entrera dans le match/,
    );
    expect(invitationText(['Hugo', 'Léa', 'Max'])).toMatch(
      /^Hugo, Léa et Max recevront .* n’entreront/,
    );
  });
});
