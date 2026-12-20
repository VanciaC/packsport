import { agree, agreeAll, type Sex } from '@/shared/grammar';
import { anchors, targets, type Target } from '@/shared/links';
import type { NewsItem, NewsPage } from '@/shared/ui';

/**
 * "Du nouveau !" on the home page (#221), without React: only what is new or waiting for the
 * player. Each row opens the exact place where it is dealt with (#393): a match at its score,
 * its stats sheet or a player's declared stats, "Noter" at that match, the request to answer
 * highlighted. Several matches waiting for the same thing make one row each. Nothing left:
 * "Rien à signaler". Each row also names the main pages whose own panel shows it (#392), and,
 * when it can wait, the key "Marquer comme fait" sends (#394): a key the server keeps for what is
 * to do (`rate:<match>`...), `seen:...` for what is only news and is marked seen where it was.
 * A new declaration or a new request has a new key, so its row comes back.
 */

/** A match waiting for something: its id, and its date to tell the rows apart. */
export type MatchRef = { id: string; playedAt?: string };

export type NewsInput = {
  /** The matches whose teammates wait for my rating, and their sexes for the wording (#183). */
  toRate: readonly { matchId: string; playedAt?: string; left: number; sexes: Sex[] }[];
  /** The player's own sex: "Invitée" for a woman. */
  mySex: Sex;
  /** What reached the card since the last look (#188): a new match card, new ratings, or null. */
  cardNews: 'nouvelle carte' | 'nouvelles notes' | null;
  /** #56: badges unlocked since the last visit to "Mes badges", as a row; null for none. */
  badgeNews: { label: string; detail: string; count: number } | null;
  /** #300: card rewards unlocked since the last visit to "Personnaliser ma carte"; null for none. */
  rewardNews: { label: string; detail: string; count: number } | null;
  /** The matches I am invited to. */
  matchInvitations: readonly string[];
  /** The challenges my teams received. */
  challengesReceived: readonly string[];
  /** #270: matches where a team I manage was declared the opponent, to confirm. */
  opponentRequests: readonly string[];
  /** #297: matches whose contested score waits for my answer. */
  scoreContests: readonly MatchRef[];
  /** #349: matches whose score my team must answer ("Score correct" or contest it). */
  scoresToConfirm?: readonly MatchRef[];
  /** #349: matches with a score where a side I manage has no stats yet, and that side. */
  statsToEnter?: readonly (MatchRef & { side: 'A' | 'B' })[];
  /** #350: matches where players of the sides I manage declared stats, how many, and when the latest. */
  declarationsToAnswer?: readonly (MatchRef & { count: number; at?: number })[];
  /** #373: the matches whose manager asked me for my stats, and when. */
  statsAsked?: readonly (MatchRef & { at?: number })[];
  /** #373: the matches where my declared stats were corrected, not seen yet. */
  statsCorrected?: readonly MatchRef[];
  /** The matches someone else put me in (a friend recording it, my team), not opened yet. */
  addedToMatches?: readonly MatchRef[];
  /** The teams inviting me. */
  teamInvitations: readonly string[];
  /** The players asking to be my friends. */
  friendRequests: readonly string[];
  /** #357: the names of who accepted my friend requests since I last looked. */
  acceptedFriends?: readonly string[];
  /** #394: the keys of the rows marked done, on any device: those rows are left out. */
  done?: ReadonlySet<string>;
};

export type { NewsItem };

/** The pages a row shows on, besides the home page. */
const on = {
  matches: ['matches'],
  rate: ['rate'],
  pack: ['pack'],
  teams: ['teams'],
  friends: ['friends'],
} as const satisfies Record<NewsPage, readonly NewsPage[]>;

/** A challenge is answered on "Mes matchs", and a team's manager looks for it on "Mes équipes". */
const CHALLENGE_PAGES: readonly NewsPage[] = ['matches', 'teams'];

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

const DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

/** "jeu. 10 déc. · …": the day of the match first, so two rows about two matches differ. */
function onDay(playedAt: string | undefined, text: string): string {
  return playedAt ? `${DAY.format(new Date(playedAt))} · ${text}` : text;
}

/** "Léa, Hugo et Sami", "Léa, Hugo et 2 autres": a few names, the rest counted. */
function listNames(names: readonly string[]): string {
  if (names.length <= 3) {
    return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`;
  }
  return `${names.slice(0, 2).join(', ')} et ${names.length - 2} autres`;
}

/**
 * Requests answered on a list (invitations, challenges...): one opens its own row highlighted,
 * several the list of them, where each is answered.
 */
function requestTarget(
  ids: readonly string[],
  page: (focus: string) => Target,
  one: (id: string) => string,
  all: string,
): Target {
  return page(ids.length === 1 ? one(ids[0]) : all);
}

/** The rows of "Du nouveau !", most urgent first: rating closes after 72 hours. */
export function homeNews(input: NewsInput): NewsItem[] {
  const items: NewsItem[] = [];
  for (const match of input.toRate) {
    const waiting =
      match.left > 1
        ? agreeAll(match.sexes, 'joueurs attendent', 'joueuses attendent')
        : agreeAll(match.sexes, 'joueur attend', 'joueuse attend');
    items.push({
      key: `rate:${match.matchId}`,
      done: `rate:${match.matchId}`,
      pages: on.rate,
      icon: 'star',
      label: agreeAll(match.sexes, 'Noter mes coéquipiers', 'Noter mes coéquipières'),
      detail: onDay(match.playedAt, `${match.left} ${waiting} ta note`),
      badge: match.left,
      target: targets.rate(match.matchId),
    });
  }
  if (input.cardNews) {
    const newCard = input.cardNews === 'nouvelle carte';
    items.push({
      key: 'card',
      done: 'seen:card',
      pages: on.pack,
      icon: 'card',
      label: newCard ? 'Nouvelle carte dispo !' : 'Nouvelles notes !',
      detail: newCard ? 'La carte de ton dernier match t’attend' : 'Ta carte a bougé, va voir',
      badge: 0,
      target: targets.card(),
    });
  }
  // The badges' ceremony shows the new ones as the page opens (#315).
  if (input.badgeNews) {
    items.push({
      key: 'badges',
      done: 'seen:badges',
      pages: on.pack,
      icon: 'trophy',
      label: input.badgeNews.label,
      detail: input.badgeNews.detail,
      badge: input.badgeNews.count > 1 ? input.badgeNews.count : 0,
      target: targets.badges(),
    });
  }
  if (input.rewardNews) {
    items.push({
      key: 'rewards',
      done: 'seen:rewards',
      pages: on.pack,
      icon: 'card',
      label: input.rewardNews.label,
      detail: input.rewardNews.detail,
      badge: input.rewardNews.count > 1 ? input.rewardNews.count : 0,
      target: targets.rewards(),
    });
  }
  const challenges = input.challengesReceived;
  if (challenges.length > 0) {
    items.push({
      key: 'challenges',
      pages: CHALLENGE_PAGES,
      icon: 'trophy',
      label: challenges.length > 1 ? 'Des équipes te défient' : 'Une équipe te défie',
      detail: `${plural(challenges.length, 'défi', 'défis')} à accepter ou refuser`,
      badge: challenges.length,
      target: requestTarget(challenges, targets.matches, anchors.challenge, anchors.challenges),
    });
  }
  const opponents = input.opponentRequests;
  if (opponents.length > 0) {
    items.push({
      key: 'opponent-requests',
      pages: on.matches,
      icon: 'shield',
      label: opponents.length > 1 ? 'Des matchs à confirmer' : 'Un match à confirmer',
      detail: 'Ton équipe a été déclarée adversaire : qui a joué ?',
      badge: opponents.length,
      target: requestTarget(
        opponents,
        targets.matches,
        anchors.opponentRequest,
        anchors.opponentRequests,
      ),
    });
  }
  for (const match of input.scoreContests) {
    items.push({
      key: `score-contest:${match.id}`,
      pages: on.matches,
      icon: 'shield',
      label: 'Un score contesté',
      detail: onDay(match.playedAt, 'Accepte ou propose le tien'),
      badge: 0,
      target: targets.match(match.id, anchors.score),
    });
  }
  for (const match of input.scoresToConfirm ?? []) {
    items.push({
      key: `score-to-confirm:${match.id}`,
      done: `score:${match.id}`,
      pages: on.matches,
      icon: 'shield',
      label: 'Un score à confirmer',
      detail: onDay(match.playedAt, 'Score correct, ou conteste-le'),
      badge: 0,
      target: targets.match(match.id, anchors.score),
    });
  }
  for (const match of input.statsToEnter ?? []) {
    items.push({
      key: `stats-to-enter:${match.id}`,
      done: `stats:${match.id}:${match.side}`,
      pages: on.matches,
      icon: 'ball',
      label: 'Saisis les stats de ton équipe',
      detail: onDay(match.playedAt, 'Les buts et les passes décisives'),
      badge: 0,
      target: targets.match(match.id, anchors.stats(match.side)),
    });
  }
  for (const match of input.declarationsToAnswer ?? []) {
    items.push({
      key: `declarations:${match.id}`,
      done: match.at ? `declarations:${match.id}:${match.at}` : undefined,
      pages: on.matches,
      icon: 'check',
      label: 'Des stats à valider',
      detail: onDay(
        match.playedAt,
        `${plural(match.count, 'déclaration', 'déclarations')} de tes joueurs`,
      ),
      badge: match.count,
      target: targets.match(match.id, anchors.firstDeclaration),
    });
  }
  for (const match of input.statsAsked ?? []) {
    items.push({
      key: `stats-asked:${match.id}`,
      done: match.at ? `stats-asked:${match.id}:${match.at}` : undefined,
      pages: on.matches,
      icon: 'ball',
      label: 'T’en as mis combien ?',
      detail: onDay(match.playedAt, 'Ton équipe te demande tes buts et passes décisives'),
      badge: 0,
      target: targets.match(match.id, anchors.myStats),
    });
  }
  for (const match of input.statsCorrected ?? []) {
    items.push({
      key: `stats-corrected:${match.id}`,
      done: `seen:corrected:${match.id}`,
      pages: on.matches,
      icon: 'check',
      label: 'Tes stats ont été corrigées',
      detail: onDay(match.playedAt, 'Ton équipe les a ajustées à la feuille du match'),
      badge: 0,
      target: targets.match(match.id, anchors.myStats),
    });
  }
  for (const match of input.addedToMatches ?? []) {
    items.push({
      key: `match-added:${match.id}`,
      done: `seen:added:${match.id}`,
      pages: on.matches,
      icon: 'calendar',
      label: agree(input.mySex, 'Inscrit à un match', 'Inscrite à un match'),
      detail: onDay(match.playedAt, 'On t’a mis dans la feuille du match'),
      badge: 0,
      target: targets.match(match.id),
    });
  }
  const invitations = input.matchInvitations;
  if (invitations.length > 0) {
    items.push({
      key: 'match-invitations',
      pages: on.matches,
      icon: 'calendar',
      label: agree(input.mySex, 'Invité à un match', 'Invitée à un match'),
      detail: `${plural(invitations.length, 'invitation', 'invitations')} à un match`,
      badge: invitations.length,
      target: requestTarget(
        invitations,
        targets.matches,
        anchors.matchInvitation,
        anchors.matchInvitations,
      ),
    });
  }
  const teams = input.teamInvitations;
  if (teams.length > 0) {
    items.push({
      key: 'team-invitations',
      pages: on.teams,
      icon: 'team',
      label: agree(input.mySex, 'Invité dans une équipe', 'Invitée dans une équipe'),
      detail: `${plural(teams.length, 'invitation', 'invitations')} à rejoindre une équipe`,
      badge: teams.length,
      target: requestTarget(teams, targets.teams, anchors.teamInvitation, anchors.teamInvitations),
    });
  }
  const friends = input.friendRequests;
  if (friends.length > 0) {
    items.push({
      key: 'friends',
      pages: on.friends,
      icon: 'user-plus',
      label: 'Demandes d’amis',
      detail: `${plural(friends.length, 'demande', 'demandes')} à accepter`,
      badge: friends.length,
      target: requestTarget(
        friends,
        targets.friends,
        anchors.friendRequest,
        anchors.friendRequests,
      ),
    });
  }
  const accepted = input.acceptedFriends ?? [];
  if (accepted.length > 0) {
    items.push({
      key: 'friends-accepted',
      done: 'seen:friends-accepted',
      pages: on.friends,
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
      target: targets.friends(),
    });
  }
  // #394: what the player marked done, on this device or another.
  return input.done ? items.filter((item) => !item.done || !input.done!.has(item.done)) : items;
}
