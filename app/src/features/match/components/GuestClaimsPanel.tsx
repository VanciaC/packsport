import { View } from 'react-native';

import { GuestClaimLink } from '@/features/account';
import { PersonRow } from '@/features/friend';
import { Panel } from '@/shared/ui';

import { useMatchGuestClaimLink } from '../api/useGuestClaimLink';
import type { MyMatch } from '../api/useMyMatches';

/**
 * For the creator of a match, its guests (US-52): a link for each, so they take back their
 * profile, this match and the others, by creating their account. Nothing when there is none.
 */
export function GuestClaimsPanel({ match }: { match: MyMatch }) {
  const makeLink = useMatchGuestClaimLink(match.id ?? '');
  const guests = [...(match.sideA?.players ?? []), ...(match.sideB?.players ?? [])].filter(
    // US-06: a player who deleted their account is no guest to claim.
    (player) => player.guest && !player.deleted,
  );
  if (!match.createdByMe || guests.length === 0) return null;

  return (
    <Panel
      title="Invités sans l’app"
      hint="Envoie-leur un lien : en créant leur compte, ils retrouvent leurs matchs et leurs notes."
    >
      <View className="gap-2">
        {guests.map((guest) => (
          <PersonRow
            key={guest.id}
            name={guest.displayName ?? ''}
            detail="Sans l’app"
            photoUrl={guest.photoUrl}
          >
            <GuestClaimLink
              guestName={guest.displayName ?? ''}
              make={() => makeLink.mutateAsync(guest.id ?? '')}
              compact
            />
          </PersonRow>
        ))}
      </View>
    </Panel>
  );
}
