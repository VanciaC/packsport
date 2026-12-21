import type { components } from '@/shared/api/schema';

/** What the app explains once to each player (#371), as the API names it. */
export type Tip = NonNullable<components['schemas']['MeResponse']['seenTips']>[number];

/** A tip pointing at an element of a screen, the first time it opens. */
export type ScreenTip = Exclude<Tip, 'WELCOME'>;

export const TIP_TEXTS: Record<ScreenTip, { title: string; message: string }> = {
  CARD: {
    title: 'Ta carte',
    message:
      'Elle suit tes matchs : après chacun, tes coéquipiers te notent et ta carte bouge. Plus tu joues, plus elle te ressemble.',
  },
  RADAR: {
    title: 'Ton radar',
    message:
      'Une branche par qualité (vitesse, technique…). Chaque valeur est la moyenne de tes notes de match, dès que 3 joueurs t’ont noté. Touche une branche pour son détail.',
  },
  RATE: {
    title: 'Noter tes coéquipiers',
    message:
      'Un geste par joueur : Moins bien, Comme d’hab ou Mieux. Tu peux affiner sur son radar. Note au moins 2 joueurs pour que le match compte sur ta propre carte.',
  },
  BADGES: {
    title: 'Tes badges',
    message:
      'Ils se débloquent tout seuls en jouant : matchs, buts, bonnes notes, fair-play… Chacun a plusieurs niveaux, et certains débloquent des looks pour ta carte.',
  },
};

/** One step of the welcome tour. */
export type TourStep = {
  icon: 'calendar' | 'star' | 'card' | 'trophy' | 'bell';
  title: string;
  text: string;
  /** The step offers to turn notifications on, instead of only explaining. */
  offersPush?: boolean;
};

/** The welcome tour (#371): how a player's card comes to life, in four steps. */
const TOUR_STEPS: TourStep[] = [
  {
    icon: 'calendar',
    title: 'Joue un match',
    text: 'Crée un match dans « Mes matchs » ou rejoins celui d’un ami, puis saisis le score.',
  },
  {
    icon: 'star',
    title: 'Note les autres',
    text: 'Après le match, tu as 72 h pour noter tes coéquipiers, en un geste par joueur. Eux te notent aussi.',
  },
  {
    icon: 'card',
    title: 'Ta carte évolue',
    text: 'Tes notes deviennent ta carte et son radar. Elles comptent dès que 3 joueurs t’ont noté.',
  },
  {
    icon: 'trophy',
    title: 'Débloque des badges',
    text: 'Matchs joués, buts, fair-play… chaque exploit débloque un badge, et des looks pour ta carte.',
  },
];

const PUSH_STEP: TourStep = {
  icon: 'bell',
  title: 'Ne rate rien',
  text: 'Une invitation, des potes à noter, une nouvelle carte : on te prévient, même quand l’app est fermée. Tu choisis pour quoi.',
  offersPush: true,
};

/** The steps of the tour, ending on the notifications (#405) where they can be turned on. */
export function tourSteps(offerPush: boolean): TourStep[] {
  return offerPush ? [...TOUR_STEPS, PUSH_STEP] : TOUR_STEPS;
}

/**
 * Whether a tip shows: not seen yet, and only once `after` (the tip shown before it on the same
 * screen) is seen, so a screen never shows two tips at once. Nothing shows while the player is
 * unknown (`seen` undefined: still loading), lest a tip flash before the API says it was seen.
 */
export function showsTip(tip: Tip, seen: readonly Tip[] | undefined, after?: Tip): boolean {
  if (!seen || seen.includes(tip)) return false;
  return after === undefined || seen.includes(after);
}

/** The rules of "Comment ça marche ?" (#371), in the order a player meets them. */
export const HOW_IT_WORKS: { title: string; points: string[] }[] = [
  {
    title: 'Les matchs',
    points: [
      'Crée un match dans « Mes matchs », ajoute les joueurs (avec ou sans compte) et saisis le score.',
      'Le créateur valide le match ; sans lui, il se valide tout seul 72 h après sa création.',
      'Chacun peut donner ses buts et passes décisives : pas besoin de tout noter pendant le match.',
    ],
  },
  {
    title: 'Les notes',
    points: [
      'Une fois le match validé, tu as 72 h pour noter tes coéquipiers, de 1 à 10.',
      'Un geste suffit : Moins bien, Comme d’hab ou Mieux, par rapport à son niveau habituel. Tu peux affiner qualité par qualité sur son radar.',
      '« Pas assez vu » : tu ne notes pas un joueur que tu n’as pas vu jouer.',
      'Note au moins 2 joueurs : sinon, ce match ne compte pas encore sur ta carte.',
    ],
  },
  {
    title: 'Ta carte',
    points: [
      'Pour chaque match, ta note dans une qualité est la médiane des notes reçues : une note isolée, trop haute ou trop basse, ne fait pas tout bouger.',
      'Ta carte fait la moyenne de tes matchs sur la période choisie (dernier match, 30 jours, saison…).',
      'Une qualité s’affiche dès que 3 joueurs différents t’ont noté, pour que personne ne soit reconnu.',
      'Ta note globale est la moyenne des qualités de ton radar.',
      'Ton auto-évaluation, dans « Réglages », se compare à ce que pensent les autres, sans compter dans ta carte.',
    ],
  },
  {
    title: 'Les badges',
    points: [
      'Ils se débloquent tout seuls : matchs joués, buts, bonnes notes, fair-play…',
      'Chaque badge a plusieurs niveaux, du bronze à la légende ; les exploits sont mythiques.',
      'Certains débloquent des looks (fond, cadre, aura…) dans « Personnaliser ma carte » et des atouts à afficher sur ta carte.',
    ],
  },
];
