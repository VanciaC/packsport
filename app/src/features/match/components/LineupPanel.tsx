import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { PersonRow } from '@/features/friend';
import { Button, ConfirmButton, Notice, Panel, TextField, type TextFieldInput } from '@/shared/ui';

import { useAddMatchGuest, useRemoveMatchPlayer } from '../api/useLineup';
import type { MyMatch } from '../api/useMyMatches';
import { freeSpots } from '../model/invitations';
import { canTakeOut, editableSides, missingText } from '../model/lineup';
import { sideLabel } from '../model/matchDisplay';

/**
 * "Composition" on a match to come (#210): the manager of a side adds a guest, someone without
 * the app, or takes out a player who won't come. One panel per side they manage. Friends with
 * the app join through "Inviter un joueur" (US-54).
 */
export function LineupPanel({ match }: { match: MyMatch }) {
  return (
    <>
      {editableSides(match).map((side) => (
        <SideLineup key={side} match={match} side={side} />
      ))}
    </>
  );
}

function SideLineup({ match, side }: { match: MyMatch; side: 'A' | 'B' }) {
  const add = useAddMatchGuest();
  const remove = useRemoveMatchPlayer();
  const [guest, setGuest] = useState('');
  const [error, setError] = useState<string | null>(null);
  const guestInput = useRef<TextFieldInput>(null);
  const view = side === 'A' ? match.sideA : match.sideB;
  const missing = missingText(match, side);

  const addGuest = async () => {
    if (!guest.trim()) return;
    const problem = await add.mutateAsync({ matchId: match.id!, side, name: guest });
    setError(problem);
    if (!problem) {
      setGuest('');
      // The field keeps the focus, so the next guest is typed straight away.
      guestInput.current?.focus();
    }
  };

  return (
    <Panel
      title={`Composition · ${sideLabel(view?.name, side)}`}
      hint="Jusqu’au coup d’envoi : ajoute un invité sans l’app, ou retire un absent."
    >
      {error ? <Notice tone="error" message={error} /> : null}
      <View className="gap-2">
        {(view?.players ?? []).map((player) => (
          <PersonRow
            key={player.id}
            name={player.displayName ?? ''}
            detail={player.guest ? 'Sans l’app' : player.handle ? `@${player.handle}` : null}
            photoUrl={player.photoUrl}
            profileId={player.guest ? null : player.id}
          >
            {canTakeOut(match, side, player.id ?? '') ? (
              <ConfirmButton
                label="Retirer"
                title={`Retirer ${player.displayName} ?`}
                message={`${player.displayName} ne fera plus partie de ce match. Tu pourras l’inviter à nouveau.`}
                confirmLabel="Retirer du match"
                variant="secondary"
                size="sm"
                loading={remove.isPending && remove.variables?.playerId === player.id}
                onConfirm={async () =>
                  setError(await remove.mutateAsync({ matchId: match.id!, playerId: player.id! }))
                }
              />
            ) : (
              <Text className="font-body-semibold text-xs text-ink-muted">Responsable</Text>
            )}
          </PersonRow>
        ))}
      </View>
      {missing ? (
        <Text className="font-body-semibold text-sm text-ink-muted">{missing}</Text>
      ) : null}
      {freeSpots(match, side) === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Équipe complète, remplaçants et invitations compris.
        </Text>
      ) : (
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <TextField
              ref={guestInput}
              label="Ajouter un invité, sans l’app"
              value={guest}
              onChangeText={setGuest}
              submitBehavior="submit"
              onSubmitEditing={addGuest}
            />
          </View>
          <Button
            label="Ajouter"
            variant="secondary"
            size="sm"
            loading={add.isPending}
            disabled={!guest.trim()}
            onPress={addGuest}
          />
        </View>
      )}
    </Panel>
  );
}
