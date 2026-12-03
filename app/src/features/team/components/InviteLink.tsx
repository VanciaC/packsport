import { Text, View } from 'react-native';

import { Button, ConfirmButton, ShareLinkButton } from '@/shared/ui';

import { useDisableInviteLink, useRenewInviteLink } from '../api/useTeamLink';
import type { TeamDetails } from '../api/useTeams';
import { joinPath } from '../model/teamLink';

/**
 * A captain's invitation link (US-08): shared by WhatsApp, SMS…, whoever opens it creates their
 * account or logs in, then joins the team at once. It keeps working until the captain turns it
 * off, or makes a new one, which kills the old.
 */
export function InviteLink({
  team,
  onError,
}: {
  team: TeamDetails;
  onError: (error: string | null) => void;
}) {
  const renew = useRenewInviteLink();
  const disable = useDisableInviteLink();
  const token = team.inviteToken;
  const busy = renew.isPending || disable.isPending;

  return (
    <View className="gap-2">
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        Lien d’invitation
      </Text>
      <Text className="font-body text-sm text-ink-muted">
        {token
          ? 'Celui qui l’ouvre crée son compte ou se connecte, puis rejoint l’équipe tout de suite.'
          : 'Un lien à partager dans ton groupe : il rejoint l’équipe sans que tu aies à l’inviter.'}
      </Text>
      {token ? (
        <View className="flex-row flex-wrap items-start gap-2">
          <ShareLinkButton
            path={joinPath(token)}
            title={`Rejoins ${team.name} sur PackSport`}
            label="Partager le lien"
          />
          <ConfirmButton
            label="Nouveau lien"
            title="Créer un nouveau lien ?"
            message="L’ancien lien ne marchera plus : ceux qui ne l’ont pas encore ouvert auront besoin du nouveau."
            confirmLabel="Nouveau lien"
            variant="secondary"
            size="sm"
            disabled={busy}
            onConfirm={async () => onError(await renew.mutateAsync(team.id!))}
          />
          <ConfirmButton
            label="Désactiver"
            title="Désactiver le lien ?"
            message="Plus personne ne pourra rejoindre l’équipe avec ce lien. Tu pourras en créer un autre."
            confirmLabel="Désactiver le lien"
            variant="danger"
            size="sm"
            disabled={busy}
            onConfirm={async () => onError(await disable.mutateAsync(team.id!))}
          />
        </View>
      ) : (
        <View className="self-start">
          <Button
            label="Créer un lien d’invitation"
            icon="share"
            variant="secondary"
            size="sm"
            loading={renew.isPending}
            onPress={async () => onError(await renew.mutateAsync(team.id!))}
          />
        </View>
      )}
    </View>
  );
}
