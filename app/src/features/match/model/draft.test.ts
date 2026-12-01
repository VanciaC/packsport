import { draftSummary, isExpired, isWorthKeeping, parseDraft, type MatchDraft } from './draft';
import type { NewMatchForm } from './newMatch';

const fresh: NewMatchForm = {
  date: '01/12/2026',
  time: '19:00',
  location: '',
  playersPerSide: 5,
  sideA: { players: [{ id: 'me', displayName: 'Moi' }], guests: [] },
  sideB: { players: [], guests: [] },
};
const draft: MatchDraft = {
  form: { ...fresh, location: 'Le Five', sideB: { players: [], guests: ['Karim'] } },
  savedAt: '2026-12-01T10:00:00.000Z',
};

describe('isExpired', () => {
  test('after 3 days', () => {
    expect(isExpired(draft, new Date('2026-12-04T09:00:00Z'))).toBe(false);
    expect(isExpired(draft, new Date('2026-12-04T11:00:00Z'))).toBe(true);
    expect(isExpired({ ...draft, savedAt: 'never' })).toBe(true);
  });
});

describe('isWorthKeeping', () => {
  test('a form only opened is not a draft', () => {
    expect(isWorthKeeping({ ...fresh }, fresh)).toBe(false);
    expect(isWorthKeeping({ ...fresh, location: '  ' }, fresh)).toBe(false);
  });

  test('anything typed or picked is', () => {
    expect(isWorthKeeping({ ...fresh, location: 'Le Five' }, fresh)).toBe(true);
    expect(isWorthKeeping({ ...fresh, playersPerSide: 7 }, fresh)).toBe(true);
    expect(isWorthKeeping({ ...fresh, sideA: { players: [], guests: [] } }, fresh)).toBe(true);
  });
});

describe('parseDraft', () => {
  test('reads back what was stored', () => {
    expect(parseDraft(JSON.stringify(draft))).toEqual(draft);
  });

  test('null for nothing, broken text or another shape', () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft('{oops')).toBeNull();
    expect(parseDraft(JSON.stringify({ form: { date: 1 }, savedAt: 'x' }))).toBeNull();
  });
});

describe('draftSummary', () => {
  test('players, date and place', () => {
    expect(draftSummary(draft)).toBe('2 joueurs · 01/12/2026 · Le Five');
  });
});
