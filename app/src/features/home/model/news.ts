import type { Href } from 'expo-router';

import { agree, agreeAll, type Sex } from '@/shared/grammar';
import type { IconName } from '@/shared/ui';

/**
 * "Du nouveau !" on the home page (#221), without React: only what is new or waiting for the
 * player, each row opening the page where it is dealt with. Nothing left: "Rien à signaler".
 */

export type NewsInput = {
  /** Teammates left to rate, and their sexes for the wording (#183). */
  leftToRate: number;
  leftSexes: Sex[];
  /** The player's own sex: "Invitée" for a woman. */
  mySex: Sex;
  /** What reached the card since the last look (#188): a new match card, new ratings, or null. */
  cardNews: 'nouvelle carte' | 'nouvelles notes' | null;
  /** #56: badges unlocked since the last visit to "Mes badges", as a row; null for none. */
  badgeNews: { label: string; detail: string; count: number } | null;
  /** #300: card rewards unlocked since the last visit to "Personnaliser ma carte"; null for none. */
  rewardNews: { label: string; detail: string; count: number } | null;
  matchInvitations: number;
  challengesReceived: number;
  /** #270: matches where a team I manage was declared the opponent, to confirm. */
  opponentRequests: number;
  /** #297: contested scores waiting for my answer. */
  scoreContests: number;
  /** #349: scores my team must answer ("Score correct" or contest them). */
  scoresToConfirm?: number;
  /** #349: matches with a score where a side I manage has no stats yet. */
  statsToEnter?: number;
  /** #350: players of the sides I manage whose declared stats wait for my answer. */
  declarationsToAnswer?: number;
  /** #373: the matches whose manager asked me for my stats. */
  statsAsked?: readonly string[];
  /** #373: the matches where my declared stats were corrected, not seen yet. */
  statsCorrected?: readonly string[];
  /** The matches someone else put me in (a friend recording it, my team), not opened yet. */
  addedToMatches?: readonly string[];
  teamInvitations: number;
  friendRequests: number;
  /** #357: the names of who accepted my friend requests since I last looked. */
  acceptedFriends?: readonly string[];
};

export type NewsItem = {
  key: string;
  icon: IconName;
  label: string;
  detail: string;
  /** The count on the row; 0 shows none. */
  badge: number;
  href: Href;
  /** The section of the page to show (#232); none: the top of the page. */
  focus?: string;
  /** #373: what the page needs besides, e.g. the match to open. */
  params?: Record<string, string>;
};

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** The rows of "Du nouveau !", most urgent first: rating closes after 72 hours. */
/** "Léa, Hugo et Sami", "Léa, Hugo et 2 autres": a few names, the rest counted. */
function listNames(names: readonly string[]): string {
  if (names.length <= 3) {
    return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`;
  }
  return `${names.slice(0, 2).join(', ')} et ${names.length - 2} autres`;
}

export function homeNews(input: NewsInput): NewsItem[] {
  const items: NewsItem[] = [];
  if (input.leftToRate > 0) {
    const waiting =
      input.leftToRate > 1
        ? agreeAll(input.leftSexes, 'joueurs attendent', 'joueuses attendent')
        : agreeAll(input.leftSexes, 'joueur attend', 'joueuse attend');
    items.push({
      key: 'rate',
      icon: 'star',
      label: agreeAll(input.leftSexes, 'Noter mes coéquipiers', 'Noter mes coéquipières'),
      detail: `${input.leftToRate} ${waiting} ta note`,
      badge: input.leftToRate,
      href: '/rate',
    });
  }
  if (input.cardNews) {
    const newCard = input.cardNews === 'nouvelle carte';
    items.push({
      key: 'card',
      icon: 'card',
      label: newCard ? 'Nouvelle carte dispo !' : 'Nouvelles notes !',
      detail: newCard ? 'La carte de ton dernier match t’attend' : 'Ta carte a bougé, va voir',
      badge: 0,
      href: '/card',
    });
  }
  if (input.badgeNews) {
    items.push({
      key: 'badges',
      icon: 'trophy',
      label: input.badgeNews.label,
      detail: input.badgeNews.detail,
      badge: input.badgeNews.count > 1 ? input.badgeNews.count : 0,
      href: '/card?section=badges',
    });
  }
  if (input.rewardNews) {
    items.push({
      key: 'rewards',
      icon: 'card',
      label: input.rewardNews.label,
      detail: input.rewardNews.detail,
      badge: input.rewardNews.count > 1 ? input.rewardNews.count : 0,
      href: '/card-look',
    });
  }
  if (input.challengesReceived > 0) {
    items.push({
      key: 'challenges',
      focus: 'challenges',
      icon: 'trophy',
      label: input.challengesReceived > 1 ? 'Des équipes te défient' : 'Une équipe te défie',
      detail: `${plural(input.challengesReceived, 'défi', 'défis')} à accepter ou refuser`,
      badge: input.challengesReceived,
      href: '/matches',
    });
  }
  if (input.opponentRequests > 0) {
    items.push({
      key: 'opponent-requests',
      focus: 'opponent-requests',
      icon: 'shield',
      label: input.opponentRequests > 1 ? 'Des matchs à confirmer' : 'Un match à confirmer',
      detail: 'Ton équipe a été déclarée adversaire : qui a joué ?',
      badge: input.opponentRequests,
      href: '/matches',
    });
  }
  if (input.scoreContests > 0) {
    items.push({
      key: 'score-contests',
      focus: 'score-contests',
      icon: 'shield',
      label: input.scoreContests > 1 ? 'Des scores contestés' : 'Un score contesté',
      detail: 'Accepte ou propose le tien : sans accord, le match est supprimé',
      badge: input.scoreContests,
      href: '/matches',
    });
  }
  const toConfirm = input.scoresToConfirm ?? 0;
  if (toConfirm > 0) {
    items.push({
      key: 'scores-to-confirm',
      focus: 'follow-ups',
      icon: 'shield',
      label: toConfirm > 1 ? 'Des scores à confirmer' : 'Un score à confirmer',
      detail: 'Score correct, ou conteste-le au nom de ton équipe',
      badge: toConfirm,
      href: '/matches',
    });
  }
  const toEnter = input.statsToEnter ?? 0;
  if (toEnter > 0) {
    items.push({
      key: 'stats-to-enter',
      focus: 'follow-ups',
      icon: 'ball',
      label: 'Saisis les stats de ton équipe',
      detail: `${plural(toEnter, 'match attend', 'matchs attendent')} les buts et les passes décisives`,
      badge: toEnter,
      href: '/matches',
    });
  }
  const declared = input.declarationsToAnswer ?? 0;
  if (declared > 0) {
    items.push({
      key: 'declarations',
      focus: 'follow-ups',
      icon: 'check',
      label: 'Des stats à valider',
      detail: `${plural(declared, 'déclaration', 'déclarations')} de tes joueurs en attente`,
      badge: declared,
      href: '/matches',
    });
  }
  // #373: one match opens at my stats, several at "Mes matchs".
  const toMatch = (ids: readonly string[]) =>
    ids.length === 1
      ? { href: '/match' as Href, params: { id: ids[0] }, focus: 'my-stats' }
      : { href: '/matches' as Href };
  const asked = input.statsAsked ?? [];
  if (asked.length > 0) {
    items.push({
      key: 'stats-asked',
      icon: 'ball',
      label: 'T’en as mis combien ?',
      detail:
        asked.length > 1
          ? `Ton équipe te demande tes stats de ${asked.length} matchs`
          : 'Ton équipe te demande tes buts et passes décisives',
      badge: asked.length,
      ...toMatch(asked),
    });
  }
  const corrected = input.statsCorrected ?? [];
  if (corrected.length > 0) {
    items.push({
      key: 'stats-corrected',
      icon: 'check',
      label: 'Tes stats ont été corrigées',
      detail:
        corrected.length > 1
          ? `Ton équipe a ajusté tes stats de ${corrected.length} matchs`
          : 'Ton équipe les a ajustées à la feuille du match',
      badge: corrected.length,
      ...toMatch(corrected),
    });
  }
  const added = input.addedToMatches ?? [];
  if (added.length > 0) {
    items.push({
      key: 'match-added',
      icon: 'calendar',
      label: agree(input.mySex, 'Inscrit à un match', 'Inscrite à un match'),
      detail:
        added.length > 1
          ? `On t’a mis dans ${added.length} matchs`
          : 'On t’a mis dans la feuille d’un match',
      badge: added.length,
      ...(added.length === 1
        ? { href: '/match' as Href, params: { id: added[0] } }
        : { href: '/matches' as Href }),
    });
  }
  if (input.matchInvitations > 0) {
    items.push({
      key: 'match-invitations',
      focus: 'match-invitations',
      icon: 'calendar',
      label: agree(input.mySex, 'Invité à un match', 'Invitée à un match'),
      detail: `${plural(input.matchInvitations, 'invitation', 'invitations')} à un match`,
      badge: input.matchInvitations,
      href: '/matches',
    });
  }
  if (input.teamInvitations > 0) {
    items.push({
      key: 'team-invitations',
      focus: 'team-invitations',
      icon: 'team',
      label: agree(input.mySex, 'Invité dans une équipe', 'Invitée dans une équipe'),
      detail: `${plural(input.teamInvitations, 'invitation', 'invitations')} à rejoindre une équipe`,
      badge: input.teamInvitations,
      href: '/teams',
    });
  }
  if (input.friendRequests > 0) {
    items.push({
      key: 'friends',
      focus: 'friend-requests',
      icon: 'user-plus',
      label: 'Demandes d’amis',
      detail: `${plural(input.friendRequests, 'demande', 'demandes')} à accepter`,
      badge: input.friendRequests,
      href: '/friends',
    });
  }
  const accepted = input.acceptedFriends ?? [];
  if (accepted.length > 0) {
    items.push({
      key: 'friends-accepted',
      icon: 'user-plus',
      label:
        accepted.length > 1
          ? `${accepted.length} demandes acceptées`
          : `${accepted[0]} a accepté ta demande`,
      detail:
        accepted.length > 1
          ? `Vous êtes maintenant amis avec ${listNames(accepted)}`
          : 'Vous êtes maintenant amis',
      badge: accepted.length,
      href: '/friends',
    });
  }
  return items;
}
