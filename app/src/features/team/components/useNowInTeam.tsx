import { apiUrl } from '@/shared/config';
import { Crest, useAnnounce } from '@/shared/ui';

import { nowInTeamText } from '../model/teams';

/**
 * #357: opens "Bienvenue dans l'équipe !" once the player joined a team (an invitation accepted
 * or a link), with its crest and a button to its page.
 */
export function useNowInTeam(): (team: {
  id: string;
  name?: string;
  crestUrl?: string | null;
  color?: string | null;
}) => void {
  const announce = useAnnounce();
  return (team) => {
    const { title, message } = nowInTeamText(team.name);
    announce({
      title,
      message,
      picture: (
        <Crest name={team.name ?? ''} uri={apiUrl(team.crestUrl)} color={team.color} size={72} />
      ),
      actionLabel: 'Voir l’équipe',
      href: { pathname: '/team', params: { id: team.id } },
    });
  };
}
