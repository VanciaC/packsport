import { Modal, Pressable, Text, View } from 'react-native';

import { GuestClaimLink } from '@/features/account';
import { apiUrl } from '@/shared/config';
import { ThemeScope } from '@/shared/theme';
import { Avatar, Button } from '@/shared/ui';

import { useTeamGuestClaimLink } from '../api/useTeamLink';

/**
 * A guest's link to take back their profile (US-52), opened by tapping or long-pressing the guest
 * in the roster, or their "Lien" button: no need to go through "Gérer". Making the link and
 * sharing it stay two taps, the share sheet needing a tap of its own.
 */
export function GuestLinkModal({
  teamId,
  guest,
  onClose,
}: {
  teamId: string;
  guest: { playerId?: string; displayName?: string; photoUrl?: string } | null;
  onClose: () => void;
}) {
  const claimLink = useTeamGuestClaimLink(teamId);
  const name = guest?.displayName ?? '';

  return (
    <Modal visible={guest !== null} transparent animationType="fade" onRequestClose={onClose}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            onPress={onClose}
            className="absolute inset-0 bg-canvas/80"
          />
          {guest ? (
            // #289: a cross to close in the corner, a short sentence, the terms in small, and one
            // main button the whole width: "Créer le lien", then "Partager le lien".
            <View className="w-full max-w-md gap-4 rounded-2xl border-2 border-brand bg-surface p-5">
              <View className="flex-row items-center gap-3">
                <Avatar name={name || '?'} photoUri={apiUrl(guest.photoUrl)} size={48} />
                <View className="min-w-0 flex-1">
                  <Text
                    accessibilityRole="header"
                    className="font-display-bold text-2xl uppercase text-ink"
                  >
                    {name}
                  </Text>
                  <Text className="font-body text-xs text-ink-muted">Sans l’app</Text>
                </View>
                <Button
                  label="Fermer"
                  icon="close"
                  iconOnly
                  variant="secondary"
                  size="xs"
                  onPress={onClose}
                />
              </View>
              <View className="gap-1.5">
                <Text className="font-body text-sm leading-5 text-ink">
                  Avec ce lien, {name} crée son compte sur ce profil : ses matchs, stats et notes le
                  suivent.
                </Text>
                <Text className="font-body text-xs leading-4 text-ink-muted">
                  Valable 7 jours, une seule fois. Un nouveau lien remplace l’ancien.
                </Text>
              </View>
              <GuestClaimLink
                guestName={name}
                make={() => claimLink.mutateAsync(guest.playerId!)}
                block
              />
            </View>
          ) : null}
        </View>
      </ThemeScope>
    </Modal>
  );
}
