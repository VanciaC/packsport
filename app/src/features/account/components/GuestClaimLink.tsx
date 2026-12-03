import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Notice, ShareLinkButton } from '@/shared/ui';

import { claimDeadline, claimPath } from '../model/guestClaim';

/** What making a link gives: the link, or why it failed. */
export type MadeClaimLink = { token: string; expiresAt?: string } | { error: string };

/**
 * The link a guest uses to take back their profile (US-52), for a match's creator or a team's
 * captain. Two steps: make it, then share it; the share sheet needs the tap itself, so it cannot
 * wait for the API. A new link kills the one made before. It works once, for 7 days.
 */
export function GuestClaimLink({
  guestName,
  make,
}: {
  guestName: string;
  /** Asks the API for a new link (the match's or the team's route). */
  make: () => Promise<MadeClaimLink>;
}) {
  const [made, setMade] = useState<MadeClaimLink | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setMade(await make());
    setBusy(false);
  }

  if (made && 'token' in made) {
    const until = claimDeadline(made.expiresAt);
    return (
      <View className="gap-1">
        <ShareLinkButton
          path={claimPath(made.token)}
          title={`${guestName}, récupère ton profil PackSport`}
          label="Partager le lien"
        />
        <Text className="font-body text-xs text-ink-muted">
          {until ? `Valable jusqu’au ${until}, ` : ''}une seule fois.
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-1">
      <Button
        label="Lien de récupération"
        icon="share"
        variant="secondary"
        size="sm"
        loading={busy}
        onPress={create}
      />
      {made && 'error' in made ? <Notice tone="error" message={made.error} /> : null}
    </View>
  );
}
