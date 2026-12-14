import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, ShareLinkButton, useErrorToast } from '@/shared/ui';

import { claimDeadline, claimPath } from '../model/guestClaim';

/** What making a link gives: the link, or why it failed. */
export type MadeClaimLink = { token: string; expiresAt?: string } | { error: string };

/**
 * The link a guest uses to take back their profile (US-52), for a match's creator or a team's
 * captain. Two steps: make it, then share it; the share sheet needs the tap itself, so it cannot
 * wait for the API. A new link kills the one made before. It works once, for 7 days.
 *
 * `compact`, beside a guest's name in a list: "Lien" then "Partager", so the name keeps its room
 * on a phone; screen readers still hear whose link it is.
 */
export function GuestClaimLink({
  guestName,
  make,
  compact = false,
  block = false,
}: {
  guestName: string;
  /** Asks the API for a new link (the match's or the team's route). */
  make: () => Promise<MadeClaimLink>;
  compact?: boolean;
  /** The main action of a window: filled, the whole width, the validity centred under it (#289). */
  block?: boolean;
}) {
  const [made, setMade] = useState<{ token: string; expiresAt?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const showError = useErrorToast();

  async function create() {
    setBusy(true);
    const result = await make();
    setBusy(false);
    // A failure shows as a toast (#225): the button stays, nothing moves beside it.
    if ('error' in result) showError(result.error);
    else setMade(result);
  }

  if (made) {
    const until = claimDeadline(made.expiresAt);
    return (
      <View className={`gap-1.5 ${compact ? 'items-end' : ''}`}>
        <ShareLinkButton
          block={block}
          path={claimPath(made.token)}
          title={`${guestName}, récupère ton profil PackSport`}
          label={compact ? 'Partager' : 'Partager le lien'}
          accessibilityLabel={`Partager le lien de récupération de ${guestName}`}
        />
        <Text className={`font-body text-xs text-ink-muted ${block ? 'text-center' : ''}`}>
          {compact
            ? until
              ? `Jusqu’au ${until}`
              : 'Une seule fois'
            : `${until ? `Valable jusqu’au ${until}, ` : ''}une seule fois.`}
        </Text>
      </View>
    );
  }

  return (
    <Button
      label={compact ? 'Lien' : block ? 'Créer le lien' : 'Lien de récupération'}
      accessibilityLabel={`Lien de récupération de ${guestName}`}
      icon="share"
      variant={block ? 'primary' : 'secondary'}
      size="sm"
      loading={busy}
      onPress={create}
    />
  );
}
