/**
 * #351, "Rejouer avec la même équipe": most five-a-side games are played by the same group, so
 * "Ajouter un match joué" starts again from my latest match: both sides (players, guests, the
 * teams picked, the referents), the place, the format and the time. The date stays to pick, and
 * everything stays editable. Without React.
 */
import { isUpcoming } from './matchTabs';
import { SIDE_NAME_MAX, type NewMatchForm, type PickedPlayer, type SideDraft } from './newMatch';

type Player = {
  id?: string;
  displayName?: string;
  photoUrl?: string;
  sex?: 'MAN' | 'WOMAN';
  guest?: boolean;
  deleted?: boolean;
};

type SideView = {
  name?: string;
  teamId?: string;
  referentId?: string;
  crestUrl?: string;
  color?: string;
  players?: readonly Player[];
};

/** One of "Mes matchs", as GET /api/me/matches gives it: what a replay needs. */
export type ReplaySource = {
  id?: string;
  playedAt?: string;
  location?: string;
  playersPerSide?: number;
  mySide?: 'A' | 'B';
  sideA?: SideView;
  sideB?: SideView;
};

/** My latest match already played with players on both sides; null without one. */
export function latestPlayed<T extends ReplaySource>(
  matches: readonly T[],
  now = new Date(),
): T | null {
  return (
    matches
      .filter((match) => match.playedAt && !isUpcoming(match, now))
      .filter((match) => (match.sideA?.players?.length ?? 0) > 0)
      .sort((a, b) => Date.parse(b.playedAt!) - Date.parse(a.playedAt!))[0] ?? null
  );
}

const TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/**
 * The form of a new match from a previous one, on top of a fresh form (its date). My side becomes
 * "Ton équipe", even if I played on side B. An opponent that was a team of the app is invited
 * again, to say who played (#270); an opponent composed by hand is copied. Deleted players are
 * left out; a referent no longer in the side is dropped.
 */
export function replayForm(match: ReplaySource, fresh: NewMatchForm): NewMatchForm {
  const mine = match.mySide === 'B' ? match.sideB : match.sideA;
  const other = match.mySide === 'B' ? match.sideA : match.sideB;
  const opponentIsATeam = Boolean(other?.teamId) && other?.teamId !== mine?.teamId;
  return {
    ...fresh,
    time: match.playedAt ? TIME.format(new Date(match.playedAt)) : fresh.time,
    location: (match.location ?? '').trim() ? match.location!.trim() : fresh.location,
    center: null,
    playersPerSide: match.playersPerSide ?? fresh.playersPerSide,
    sideA: sideOf(mine),
    sideB: opponentIsATeam
      ? {
          players: [],
          guests: [],
          name: '',
          teamId: null,
          opponentTeam: {
            id: other!.teamId!,
            name: other?.name ?? '',
            handle: '',
            crestUrl: other?.crestUrl,
            color: other?.color,
          },
        }
      : sideOf(other),
  };
}

function sideOf(view: SideView | undefined): SideDraft {
  const players: PickedPlayer[] = (view?.players ?? [])
    .filter((player) => player.id && !player.deleted)
    .map((player) => ({
      id: player.id!,
      displayName: player.displayName ?? '',
      photoUrl: player.photoUrl,
      sex: player.sex,
      guest: player.guest ?? false,
    }));
  const referentId =
    view?.referentId && players.some((player) => player.id === view.referentId && !player.guest)
      ? view.referentId
      : null;
  return {
    players,
    guests: [],
    name: (view?.name ?? '').slice(0, SIDE_NAME_MAX),
    teamId: view?.teamId ?? null,
    referentId,
  };
}
