/**
 * The words of the follow-up on the back of the card (US-36, #57), by category code. Written
 * in-house for now: the tips library an admin manages (US-37, #58) will replace this source
 * without changing how `followUp` picks its remarks.
 *
 * Each category has a few encouragements and a few tips; one is picked per debrief, so the
 * back says something new after each rated match when it can.
 */
export type CategoryWords = {
  /** "Ta passe", the subject of the titles: "Ta passe progresse". */
  subject: string;
  /** Said when the category went up. */
  cheers: readonly string[];
  /** Concrete advice when it is the point to work on. */
  tips: readonly string[];
};

const FOOTBALL: Record<string, CategoryWords> = {
  SPEED: {
    subject: 'Ta vitesse',
    cheers: [
      'Tes potes te voient filer. Sers-t’en pour appeler le ballon dans le dos.',
      'Ton démarrage fait la différence. Continue de proposer des courses en profondeur.',
    ],
    tips: [
      'Démarre avant le ballon : en five, lire l’action une seconde plus tôt vaut mieux que courir plus vite.',
      'Reste sur l’avant des pieds quand le jeu se rapproche : tu partiras plus vite sur le premier pas.',
    ],
  },
  TECHNIQUE: {
    subject: 'Ta technique',
    cheers: [
      'Ton toucher de balle rassure tes coéquipiers. Continue de garder le ballon sous pression.',
      'Tes contrôles sont plus propres. Ose un geste de plus quand tu as de l’espace.',
    ],
    tips: [
      'Oriente ton contrôle vers l’espace libre : tu gagnes une touche et tu joues plus vite.',
      'Avant de recevoir, jette un œil autour de toi : tu sauras quoi faire du ballon avant qu’il arrive.',
    ],
  },
  PASSING: {
    subject: 'Ta passe',
    cheers: [
      'Tes potes sentent la différence. Continue de jouer en une touche, c’est là que tu fais mal.',
      'Tes ballons arrivent mieux. Continue de chercher le une-deux.',
    ],
    tips: [
      'Passe dans le pied le plus éloigné du défenseur : ton coéquipier pourra enchaîner sans se faire prendre.',
      'Simple d’abord : la passe courte qui arrive vaut mieux que la passe décisive qui se perd.',
    ],
  },
  SHOOTING: {
    subject: 'Ta frappe',
    cheers: [
      'Tu cadres plus souvent. Garde ce réflexe de frapper vite.',
      'Le gardien a du travail quand tu frappes. Continue de tenter ta chance.',
    ],
    tips: [
      'À l’échauffement, enchaîne cinq frappes posées avant de chercher la puissance.',
      'Vise les côtés plutôt que la force : en five, une frappe au ras du poteau passe plus souvent.',
    ],
  },
  DEFENDING: {
    subject: 'Ta défense',
    cheers: [
      'Tes coéquipiers se sentent plus tranquilles derrière toi. Continue de te replacer.',
      'Tu récupères plus de ballons. Garde cette envie de presser.',
    ],
    tips: [
      'À la perte du ballon, replace-toi tout de suite entre lui et ton but : en five, un joueur en retard suffit.',
      'Coupe les lignes de passe plutôt que de te jeter : tu gagnes plus de ballons sans te faire éliminer.',
    ],
  },
  TEAMWORK: {
    subject: 'Ton jeu collectif',
    cheers: [
      'Tu combines plus avec tes coéquipiers. C’est aussi ce qui fait gagner les matchs serrés.',
      'Tes potes te trouvent plus disponible. Continue de te montrer.',
    ],
    tips: [
      'Parle sur le terrain : un « seul » ou un « derrière » aide plus qu’un dribble.',
      'Après chaque passe, bouge pour te rendre disponible : tes coéquipiers auront toujours une solution.',
    ],
  },
};

/** The words of a category; one this list does not know gets generic ones with its name. */
export function categoryWords(code: string, name: string): CategoryWords {
  return (
    FOOTBALL[code] ?? {
      subject: `Ta note en ${name.toLowerCase()}`,
      cheers: ['Tes coéquipiers le remarquent. Continue comme ça.'],
      tips: [
        'Demande à un coéquipier ce qu’il a vu : un conseil de quelqu’un qui joue avec toi vaut de l’or.',
      ],
    }
  );
}

/** One of the items, a different one for each seed (the number of rated matches). */
export function pick<T>(items: readonly T[], seed: number): T {
  const index = ((Math.trunc(seed) % items.length) + items.length) % items.length;
  return items[index]!;
}
