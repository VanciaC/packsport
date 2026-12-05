import { namesText, playersLeftText, waiting, waitingTitle } from './waitingFor';

const bob = { playerId: 'b', displayName: 'Bob', sex: 'MAN' as const };
const chloe = { playerId: 'c', displayName: 'Chloé', sex: 'WOMAN' as const };
const lea = { playerId: 'l', displayName: 'Léa', sex: 'WOMAN' as const };
const me = { playerId: 'me', displayName: 'Alice' };

describe('waiting', () => {
  it('tells me apart from the others', () => {
    expect(waiting([bob, me, chloe], 'me')).toEqual({ meToo: true, others: [bob, chloe] });
    expect(waiting([bob], 'me')).toEqual({ meToo: false, others: [bob] });
  });
});

describe('waitingTitle', () => {
  it('counts the others, with me when I am not done', () => {
    expect(waitingTitle({ meToo: true, others: [bob, chloe] })).toBe('Encore toi et 2 joueurs');
    expect(waitingTitle({ meToo: false, others: [bob] })).toBe('Plus que Bob à finir');
    expect(waitingTitle({ meToo: true, others: [chloe] })).toBe('Encore toi et Chloé');
  });

  it('agrees with a group of women only', () => {
    expect(waitingTitle({ meToo: false, others: [chloe, lea] })).toBe(
      'Plus que 2 joueuses à finir',
    );
    expect(playersLeftText([chloe, bob])).toBe('2 joueurs');
  });

  it('says when only I am left, and nothing once everyone is done', () => {
    expect(waitingTitle({ meToo: true, others: [] })).toBe('Il ne manque plus que toi');
    expect(waitingTitle({ meToo: false, others: [] })).toBeNull();
  });
});

describe('namesText', () => {
  it('lists up to three names, then counts the rest', () => {
    expect(namesText([bob])).toBe('Bob');
    expect(namesText([bob, chloe, lea])).toBe('Bob, Chloé et Léa');
    expect(namesText([bob, chloe, lea, me, me])).toBe('Bob, Chloé, Léa et 2 autres');
  });
});
