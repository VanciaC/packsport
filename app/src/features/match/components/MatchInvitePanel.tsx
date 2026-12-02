import { useState } from 'react';
import { Text, View } from 'react-native';

import { FriendPicker, PersonRow } from '@/features/friend';
import { agree } from '@/shared/grammar';
import { Button, Notice, Panel, Segmented } from '@/shared/ui';

import {
  useCancelMatchInvitation,
  useInviteToMatch,
  useInviteToMatchByHandle,
} from '../api/useMatchInvitations';
import type { MyMatch } from '../api/useMyMatches';
import { sideLabel } from '../model/matchDisplay';
import { freeSpots, spotsText, takenInMatch } from '../model/invitations';

/**
 * "Inviter un joueur" on a match not played yet (US-54, #86): pick a side, then one of your
 * friends, or another player by their full handle (US-60).
 * An invitation holds a spot until the friend answers; the ones waiting are listed per side, and
 * the player who sent one (or the creator) can take it back.
 */
export function MatchInvitePanel({ match }: { match: MyMatch }) {
  const invite = useInviteToMatch();
  const inviteByHandle = useInviteToMatchByHandle();
  const cancel = useCancelMatchInvitation();
  const [side, setSide] = useState<'A' | 'B'>(match.mySide ?? 'A');
  const [error, setError] = useState<string | null>(null);
  const free = freeSpots(match, side);
  const waiting = (['A', 'B'] as const).flatMap((key) =>
    ((key === 'A' ? match.sideA : match.sideB)?.invited ?? []).map((player) => ({
      player,
      side: key,
    })),
  );

  return (
    <Panel
      title="Inviter un joueur"
      hint="Un ami, ou un joueur par son identifiant complet. Une invitation garde sa place jusqu’à la réponse."
    >
      <Segmented
        label="Équipe"
        options={(['A', 'B'] as const).map((key) => ({
          value: key,
          label: `${sideLabel((key === 'A' ? match.sideA : match.sideB)?.name, key)} · ${spotsText(freeSpots(match, key))}`,
        }))}
        value={side}
        onChange={setSide}
      />
      {error ? <Notice tone="error" message={error} /> : null}
      {free === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Cette équipe est complète, remplaçants et invitations compris.
        </Text>
      ) : (
        <FriendPicker
          excluded={takenInMatch(match)}
          busy={invite.isPending || inviteByHandle.isPending}
          onHandle={async (handle) =>
            setError(await inviteByHandle.mutateAsync({ matchId: match.id!, handle, side }))
          }
          onPick={async (friend) =>
            setError(
              await invite.mutateAsync({
                matchId: match.id!,
                playerId: friend.playerId!,
                side,
              }),
            )
          }
        />
      )}

      {waiting.length > 0 ? (
        <View className="gap-2">
          <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
            En attente de réponse
          </Text>
          {waiting.map(({ player, side: key }) => (
            <PersonRow
              key={player.id}
              name={player.displayName ?? ''}
              detail={`${agree(player.sex, 'Invité', 'Invitée')} · ${sideLabel((key === 'A' ? match.sideA : match.sideB)?.name, key)}`}
              photoUrl={player.photoUrl}
            >
              <Button
                label="Annuler"
                variant="secondary"
                size="sm"
                disabled={cancel.isPending}
                onPress={async () =>
                  setError(await cancel.mutateAsync({ matchId: match.id!, playerId: player.id! }))
                }
              />
            </PersonRow>
          ))}
        </View>
      ) : null}
    </Panel>
  );
}
