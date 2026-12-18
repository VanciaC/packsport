import { agree, type Sex } from '@/shared/grammar';

import { formatRating } from './cardDisplay';
import type { RadarLine } from './myCard';
import { bestIndexes, weakestIndexes } from './packCard';
import { pick } from './coachingTips';

/** Under this gap between the best and the weakest rating, the profile is balanced. */
export const BALANCED_GAP = 0.5;

/** What a coach says of a strength, after the name: "Léa, une vraie flèche". */
function praises(code: string, sex: Sex): readonly string[] {
  switch (code) {
    case 'SPEED':
      return [
        'une vraie flèche',
        agree(sex, 'insaisissable dès qu’il accélère', 'insaisissable dès qu’elle accélère'),
      ];
    case 'TECHNIQUE':
      return [
        agree(sex, 'un vrai magicien balle au pied', 'une vraie magicienne balle au pied'),
        'un toucher de balle en or',
      ];
    case 'PASSING':
      return [
        agree(sex, 'un vrai chef d’orchestre', 'une vraie cheffe d’orchestre'),
        'toujours la bonne passe au bon moment',
      ];
    case 'SHOOTING':
      return [
        agree(sex, 'un vrai renard des surfaces', 'une vraie renarde des surfaces'),
        'une frappe qui fait trembler les filets',
      ];
    case 'DEFENDING':
      return ['un vrai mur derrière', 'intraitable dans les duels'];
    case 'TEAMWORK':
      return [
        agree(sex, 'le partenaire que tout le monde veut', 'la partenaire que tout le monde veut'),
        'le ciment de son équipe',
      ];
    default:
      return ['un vrai point fort'];
  }
}

/** What is left to work on, as a clause ("la défense reste à travailler") and as a noun. */
function remarks(code: string, sex: Sex): { clauses: readonly string[]; noun: string } {
  const pronoun = agree(sex, 'il', 'elle');
  switch (code) {
    case 'SPEED':
      return {
        clauses: ['la vitesse reste à travailler', `${pronoun} gagnerait à partir plus tôt`],
        noun: 'les appels et la vitesse',
      };
    case 'TECHNIQUE':
      return {
        clauses: [
          'le premier contrôle peut encore gagner en propreté',
          'la technique reste à peaufiner',
        ],
        noun: 'le toucher de balle',
      };
    case 'PASSING':
      return {
        clauses: [
          'la dernière passe reste à affiner',
          'le jeu de passe peut encore gagner en justesse',
        ],
        noun: 'la justesse des passes',
      };
    case 'SHOOTING':
      return {
        clauses: ['devant le but, il faut encore régler la mire', 'la frappe reste à travailler'],
        noun: 'la finition',
      };
    case 'DEFENDING':
      return {
        clauses: [
          'la défense reste à travailler',
          `${pronoun} doit encore penser à revenir défendre`,
        ],
        noun: 'le replacement défensif',
      };
    case 'TEAMWORK':
      return {
        clauses: [
          'le jeu collectif peut encore progresser',
          'il manque encore un peu de jeu à plusieurs',
        ],
        noun: 'le jeu collectif',
      };
    default:
      return { clauses: ['il reste un point à travailler'], noun: 'le point faible' };
  }
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The ways to say a strength and a weakness together. */
const PAIRS: readonly ((name: string, praise: string, clause: string, noun: string) => string)[] = [
  (name, praise, clause) => `${name}, ${praise}, mais ${clause}.`,
  (name, praise, clause) => `${capital(praise)} : c’est ${name} ! Seul bémol, ${clause}.`,
  (name, praise, clause) =>
    `Sur le terrain, ${name} c’est ${praise}. Pour passer un cap, ${clause}.`,
  (name, praise, _clause, noun) => `${name} ? ${capital(praise)}. Le chantier du moment : ${noun}.`,
  (name, praise, _clause, noun) =>
    `Ses coéquipiers le disent : ${name}, ${praise}. Reste à bosser ${noun}.`,
];

/** When no category stands out. */
function balanced(name: string, sex: Sex): readonly string[] {
  return [
    `${name}, ${agree(sex, 'un joueur complet', 'une joueuse complète')} : pas de point faible, du solide partout.`,
    `Profil équilibré pour ${name} : ${agree(sex, 'il', 'elle')} peut dépanner à tous les postes.`,
    `${name} fait tout bien : le genre de ${agree(sex, 'coéquipier', 'coéquipière')} qu’on veut dans chaque match.`,
  ];
}

/** When only one category has its ratings yet. */
function alone(name: string, praise: string): string {
  return `${name}, ${praise}. Les autres catégories attendent encore leurs notes.`;
}

/** A number from a text, the same each time: the same player keeps the same words. */
function seedOf(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

/**
 * #361: the coach's word on a profile, from its strongest and weakest categories: "Léa, une vraie
 * flèche, mais la défense reste à travailler". A balanced profile gets its own words. The words
 * are picked from the player's id and their categories, so a profile keeps its text until its
 * strong or weak point changes. Null before any category has its ratings (RG-09).
 */
export function coachComment(
  lines: readonly RadarLine[],
  player: { id?: string; name?: string; sex?: Sex },
): string | null {
  const best = bestIndexes(lines);
  const weakest = weakestIndexes(lines);
  const strong = lines[best[0] ?? -1];
  const weak = lines[weakest[0] ?? -1];
  if (!strong || !weak) return null;
  const name = player.name?.trim() || agree(player.sex, 'ce joueur', 'cette joueuse');
  const shown = lines.filter((line) => line.shown && line.value !== null);
  const seed = seedOf(`${player.id ?? ''}|${strong.code}|${weak.code}`);
  const gap = Number(formatRating(strong.value)) - Number(formatRating(weak.value));

  if (shown.length > 1 && gap < BALANCED_GAP)
    return capital(pick(balanced(name, player.sex), seed));
  const praise = pick(praises(strong.code, player.sex), seed);
  if (shown.length === 1) return capital(alone(name, praise));
  const { clauses, noun } = remarks(weak.code, player.sex);
  const clause = pick(clauses, Math.floor(seed / 2));
  // A nameless player's "cette joueuse" opens some sentences: a capital there.
  return capital(pick(PAIRS, Math.floor(seed / 4))(name, praise, clause, noun));
}
