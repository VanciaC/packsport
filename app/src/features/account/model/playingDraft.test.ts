import { draftChanges, hasChanges, type PlayingDraft } from './playingDraft';

const saved: PlayingDraft = {
  position: 'MIDFIELDER',
  strongFoot: 'RIGHT',
  atout: null,
  showPosition: true,
  showStrongFoot: true,
  showAtout: true,
};

describe('draftChanges', () => {
  test('nothing changed, nothing to send', () => {
    const changes = draftChanges(saved, { ...saved });
    expect(changes).toEqual({});
    expect(hasChanges(changes)).toBe(false);
  });

  test('only the choices that changed', () => {
    expect(draftChanges(saved, { ...saved, strongFoot: 'LEFT', atout: 'WALL' })).toEqual({
      strongFoot: 'LEFT',
      atout: 'WALL',
    });
  });

  test('a choice set back to the saved value is not sent', () => {
    expect(draftChanges(saved, { ...saved, position: 'MIDFIELDER' })).toEqual({});
  });

  test('the three switches go together when one changes', () => {
    expect(draftChanges(saved, { ...saved, showAtout: false })).toEqual({
      display: { showPosition: true, showStrongFoot: true, showAtout: false },
    });
  });

  test('never sends an empty choice', () => {
    expect(draftChanges({ ...saved, atout: 'WALL' }, { ...saved, atout: null })).toEqual({});
  });
});
