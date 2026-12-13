import type { components } from '@/shared/api/schema';

import { pick } from './coachingTips';
import { followUp } from './followUp';

type PlayerCard = components['schemas']['PlayerCardResponse'];
type Category = NonNullable<PlayerCard['categories']>[number];

function category(code: string, value: number, change: number | null = null): Category {
  return { code, value, change: change ?? undefined, shown: true, raterCount: 3 };
}

/** Six categories around 7, nothing moving: nothing to say about them. */
function card(overrides: Partial<PlayerCard> = {}): PlayerCard {
  return {
    overallValue: 7,
    matchesRated: 0,
    matchesPlayed: 0,
    categories: [
      category('SPEED', 7),
      category('TECHNIQUE', 7),
      category('PASSING', 7),
      category('SHOOTING', 7),
      category('DEFENDING', 7),
      category('TEAMWORK', 7),
    ],
    ...overrides,
  };
}

function withCategories(...changed: Category[]): PlayerCard['categories'] {
  return card().categories!.map(
    (line) => changed.find((other) => other.code === line.code) ?? line,
  );
}

function kinds(result: ReturnType<typeof followUp>): string[] {
  return result?.remarks.map((remark) => remark.kind) ?? [];
}

describe('followUp', () => {
  test('a one-match card compares with the match before', () => {
    expect(followUp(card(), 'LAST_MATCH').against).toBe('face à ton match d’avant');
    expect(followUp(card(), 'MATCH').against).toBe('face à ton match d’avant');
  });

  test('a period waits for more matches, a match is steady, when nothing stands out', () => {
    expect(followUp(card(), 'ALL_TIME').empty.title).toBe('Ton suivi arrive bientôt');
    expect(followUp(card(), 'LAST_MATCH').empty.title).toBe('Dans la lignée de ton match d’avant');
  });

  test('says what it compares with', () => {
    expect(followUp(card(), 'LAST_30_DAYS').against).toBe('face aux 30 jours d’avant');
    expect(followUp(card(), 'SEASON').against).toBe('face à ta carte d’il y a 30 jours');
    expect(followUp(card(), 'ALL_TIME').against).toBe('face à ta carte d’il y a 30 jours');
  });

  test('nothing to say while nothing stands out', () => {
    expect(followUp(card(), 'ALL_TIME').remarks).toEqual([]);
  });

  describe('progress', () => {
    test('the category that went up the most, from +0.3', () => {
      const result = followUp(
        card({
          categories: withCategories(category('PASSING', 7.6, 0.6), category('SPEED', 7.3, 0.3)),
        }),
        'LAST_30_DAYS',
      );
      expect(result?.remarks[0]).toMatchObject({
        kind: 'progress',
        label: 'Progrès',
        figure: '+0.6',
        title: 'Ta passe progresse',
      });
    });

    test('under +0.3 is no progress', () => {
      const result = followUp(
        card({ categories: withCategories(category('PASSING', 7.2, 0.2)) }),
        'ALL_TIME',
      );
      expect(kinds(result)).toEqual([]);
    });

    test('the first one on a tie', () => {
      const result = followUp(
        card({
          categories: withCategories(
            category('TECHNIQUE', 7.4, 0.4),
            category('PASSING', 7.4, 0.4),
          ),
        }),
        'ALL_TIME',
      );
      expect(result?.remarks[0]?.title).toBe('Ta technique progresse');
    });
  });

  describe('point to work on', () => {
    test('the category going down the most, from −0.3, with a tip', () => {
      const result = followUp(
        card({
          categories: withCategories(category('SHOOTING', 6.6, -0.4), category('SPEED', 6.8, -0.3)),
        }),
        'SEASON',
      );
      const work = result?.remarks[0];
      expect(work).toMatchObject({ kind: 'work', figure: '−0.4', title: 'Ta frappe a baissé' });
      expect(work?.body).toMatch(/^Tes coéquipiers te notent moins bien qu’il y a un mois\. /);
    });

    test('over 30 days, the drop is against the month before', () => {
      const result = followUp(
        card({ categories: withCategories(category('SHOOTING', 6.6, -0.4)) }),
        'LAST_30_DAYS',
      );
      expect(result?.remarks[0]?.body).toMatch(
        /^Tes coéquipiers te notent moins bien que le mois d’avant\. /,
      );
    });

    test('without a drop: the lowest category, 0.5 or more under the overall', () => {
      const result = followUp(
        card({ overallValue: 7, categories: withCategories(category('DEFENDING', 6.1)) }),
        'ALL_TIME',
      );
      expect(result?.remarks[0]).toMatchObject({
        kind: 'work',
        figure: '6.1',
        title: 'Ta défense, ton point faible',
      });
    });

    test('a category just under the overall is no weak point', () => {
      const result = followUp(
        card({ overallValue: 7, categories: withCategories(category('DEFENDING', 6.6)) }),
        'ALL_TIME',
      );
      expect(kinds(result)).toEqual([]);
    });

    test('never the category of the progress', () => {
      const result = followUp(
        card({
          overallValue: 7,
          categories: withCategories(category('DEFENDING', 6, 0.5), category('SHOOTING', 6.4)),
        }),
        'ALL_TIME',
      );
      expect(result?.remarks.map((remark) => remark.title)).toEqual([
        'Ta défense progresse',
        'Ta frappe, ton point faible',
      ]);
    });

    test('a hidden category (RG-09) says nothing', () => {
      const result = followUp(
        card({
          categories: withCategories({ code: 'DEFENDING', value: 3, change: -2, shown: false }),
        }),
        'ALL_TIME',
      );
      expect(kinds(result)).toEqual([]);
    });

    test('a different tip after each debrief', () => {
      const lines = withCategories(category('DEFENDING', 6));
      const first = followUp(card({ categories: lines, matchesRated: 4 }), 'ALL_TIME');
      const next = followUp(card({ categories: lines, matchesRated: 5 }), 'ALL_TIME');
      expect(first?.remarks[0]?.body).not.toBe(next?.remarks[0]?.body);
    });
  });

  describe('stats', () => {
    const goals = (total: number) => [
      { code: 'GOALS', total },
      { code: 'ASSISTS', total: 0 },
    ];

    test('over 30 days, goals 2 or more above the month before', () => {
      const result = followUp(
        card({
          matchesPlayed: 3,
          stats: goals(4),
          earlier: { matchesPlayed: 3, stats: goals(2), manOfTheMatch: 0 },
        }),
        'LAST_30_DAYS',
      );
      expect(result?.remarks[0]).toMatchObject({
        kind: 'stats',
        figure: '+2',
        title: '4 buts, 2 de plus que le mois d’avant',
      });
    });

    test('over 30 days, one goal more is not worth a word', () => {
      const result = followUp(
        card({
          matchesPlayed: 2,
          stats: goals(3),
          earlier: { matchesPlayed: 2, stats: goals(2), manOfTheMatch: 0 },
        }),
        'LAST_30_DAYS',
      );
      expect(kinds(result)).toEqual([]);
    });

    test('over a season, the goals per match against 30 days ago', () => {
      // 6 goals in 4 matches now (1.5 a match), 2 in 2 matches then (1.0 a match).
      const result = followUp(
        card({
          matchesPlayed: 4,
          stats: goals(6),
          earlier: { matchesPlayed: 2, stats: goals(2), manOfTheMatch: 0 },
        }),
        'SEASON',
      );
      expect(result?.remarks[0]).toMatchObject({
        figure: '+0.5',
        title: '6 buts, 1.5 par match, en hausse',
      });
    });

    test('assists when the goals say nothing', () => {
      const result = followUp(
        card({
          matchesPlayed: 3,
          stats: [
            { code: 'GOALS', total: 0 },
            { code: 'ASSISTS', total: 3 },
          ],
          earlier: { matchesPlayed: 3, stats: goals(0), manOfTheMatch: 0 },
        }),
        'LAST_30_DAYS',
      );
      expect(result?.remarks[0]?.title).toBe('3 passes décisives, 3 de plus que le mois d’avant');
    });

    test('the titles first, agreed with the player', () => {
      const result = followUp(
        card({
          sex: 'WOMAN',
          matchesPlayed: 4,
          manOfTheMatch: 2,
          stats: goals(8),
          earlier: { matchesPlayed: 4, stats: goals(1), manOfTheMatch: 0 },
        }),
        'LAST_30_DAYS',
      );
      expect(result?.remarks[0]).toMatchObject({ figure: '2', title: '2 fois Femme du match' });
    });

    test('one title', () => {
      const result = followUp(
        card({ matchesPlayed: 2, manOfTheMatch: 1, earlier: { matchesPlayed: 0, stats: [] } }),
        'SEASON',
      );
      expect(result?.remarks[0]?.title).toBe('Élu Homme du match');
      expect(result?.remarks[0]?.body).toBe('Tes potes t’ont remarqué. Continue sur ta lancée.');
    });

    test('over 30 days, as many titles as the month before is no news', () => {
      const result = followUp(
        card({
          matchesPlayed: 2,
          manOfTheMatch: 1,
          earlier: { matchesPlayed: 2, stats: [], manOfTheMatch: 1 },
        }),
        'LAST_30_DAYS',
      );
      expect(kinds(result)).toEqual([]);
    });

    test('a hidden title (null) is never mentioned', () => {
      const result = followUp(
        card({ matchesPlayed: 2, manOfTheMatch: null as unknown as number }),
        'SEASON',
      );
      expect(kinds(result)).toEqual([]);
    });

    test('otherwise a winning record, from 3 matches', () => {
      const result = followUp(
        card({ matchesPlayed: 11, record: { wins: 6, draws: 1, losses: 4 } }),
        'ALL_TIME',
      );
      expect(result?.remarks[0]).toMatchObject({
        figure: '6 / 11',
        title: '6 victoires sur 11 matchs',
      });
    });

    test('half the matches won is not a winning record', () => {
      const result = followUp(
        card({ matchesPlayed: 4, record: { wins: 2, draws: 0, losses: 2 } }),
        'ALL_TIME',
      );
      expect(kinds(result)).toEqual([]);
    });
  });

  test('three remarks at most, in order: progress, work, stats', () => {
    const result = followUp(
      card({
        matchesPlayed: 5,
        record: { wins: 4, draws: 0, losses: 1 },
        categories: withCategories(category('PASSING', 7.6, 0.6), category('DEFENDING', 6.1, -0.5)),
      }),
      'ALL_TIME',
    );
    expect(kinds(result)).toEqual(['progress', 'work', 'stats']);
    expect(result?.remarks[1]?.spoken).toMatch(/^À travailler, −0\.5 : Ta défense a baissé\. /);
  });
});

describe('pick', () => {
  test('cycles through the items with the seed', () => {
    expect([0, 1, 2, 3].map((seed) => pick(['a', 'b', 'c'], seed))).toEqual(['a', 'b', 'c', 'a']);
  });

  describe('one match', () => {
    test('the category that went up and the one that went down since the match before', () => {
      const result = followUp(
        card({
          matchesRated: 1,
          sex: 'WOMAN',
          categories: withCategories(category('SPEED', 7.6, 0.6), category('DEFENDING', 6.4, -0.6)),
        }),
        'LAST_MATCH',
      );
      expect(kinds(result)).toEqual(['progress', 'work']);
      expect(result.remarks[0].figure).toBe('+0.6');
      expect(result.remarks[1].body).toMatch(
        /^Tes coéquipiers t’ont moins bien notée qu’au match d’avant\. /,
      );
    });

    test('the title of the match first, agreed with the player', () => {
      const result = followUp(
        card({
          matchesPlayed: 1,
          manOfTheMatch: 1,
          sex: 'WOMAN',
          stats: [{ code: 'GOALS', total: 2 }],
        }),
        'MATCH',
      );
      expect(result.remarks.map((remark) => remark.title)).toEqual(['Élue Femme du match']);
    });

    test('then the goals, the assists, the win', () => {
      const goals = followUp(
        card({ matchesPlayed: 1, stats: [{ code: 'GOALS', total: 1 }] }),
        'MATCH',
      );
      expect(goals.remarks[0].title).toBe('1 but dans ce match');
      const assists = followUp(
        card({ matchesPlayed: 1, stats: [{ code: 'ASSISTS', total: 2 }] }),
        'MATCH',
      );
      expect(assists.remarks[0].title).toBe('2 passes décisives dans ce match');
      const win = followUp(
        card({ matchesPlayed: 1, record: { wins: 1, draws: 0, losses: 0 } }),
        'MATCH',
      );
      expect(win.remarks[0].title).toBe('Match gagné');
    });

    test('nothing on the stats of a lost match without a goal', () => {
      const result = followUp(
        card({ matchesPlayed: 1, record: { wins: 0, draws: 0, losses: 1 } }),
        'MATCH',
      );
      expect(result.remarks).toEqual([]);
    });
  });
});
