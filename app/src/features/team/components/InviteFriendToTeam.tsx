import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { agree } from '@/shared/grammar';
import { ThemeScope } from '@/shared/theme';
import { Button, Crest, useErrorToast, useToast } from '@/shared/ui';

import { useInviteToTeam, useMyTeams } from '../api/useTeams';
import { invitableTeams } from '../model/inviteFriend';

/**
 * "Inviter" on a friend's row (US-08): the teams I captain or manage, to pick the one to invite
 * them into; one I run alone shows all the same, so the button always says the same thing.
 * Nothing when I run no team.
 */
export function InviteFriendToTeam({
  friend,
  onDone,
  size = 'xs',
}: {
  friend: { playerId?: string; displayName?: string; sex?: 'MAN' | 'WOMAN' };
  /** Called when its window closes: the friend's actions window closes with it (#289). */
  onDone?: () => void;
  /** xs on a row of the list, sm in the friend's actions window (#289). */
  size?: 'xs' | 'sm';
}) {
  const teams = useMyTeams();
  const invite = useInviteToTeam();
  const toast = useToast();
  const setError = useErrorToast();
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    onDone?.();
  };
  const choices = invitableTeams(teams.data ?? [], friend.playerId ?? '');
  if (choices.length === 0 || !friend.playerId) return null;
  const name = friend.displayName ?? '';

  return (
    <>
      <Button
        label="Inviter dans une équipe"
        accessibilityLabel={`Inviter ${friend.displayName ?? ''} dans une équipe`}
        icon="team"
        variant="secondary"
        size={size}
        onPress={() => setOpen(true)}
      />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => close()}>
        {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
        <ThemeScope>
          <View className="flex-1 items-center justify-center p-4">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              onPress={() => close()}
              className="absolute inset-0 bg-canvas/80"
            />
            <View className="w-full max-w-md gap-4 rounded-2xl border-2 border-brand bg-surface p-5">
              <Text
                accessibilityRole="header"
                className="font-display-bold text-2xl uppercase text-ink"
              >
                Inviter {name}
              </Text>
              <Text className="font-body text-sm text-ink-muted">
                Dans quelle équipe ? {name} reçoit une invitation et choisit de la rejoindre.
              </Text>
              <View className="gap-2">
                {choices.map(({ team, status }) => (
                  <View
                    key={team.id}
                    className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2"
                  >
                    <Crest
                      name={team.name ?? ''}
                      uri={apiUrl(team.crestUrl)}
                      color={team.color}
                      size={36}
                    />
                    {/* The team's name, never cut (#289): a long one wraps. */}
                    <Text className="min-w-0 flex-1 font-body-semibold text-sm leading-5 text-ink">
                      {team.name}
                    </Text>
                    {status === 'INVITABLE' ? (
                      <Button
                        label="Inviter"
                        size="sm"
                        disabled={invite.isPending}
                        onPress={async () => {
                          const message = await invite.mutateAsync({
                            teamId: team.id!,
                            playerId: friend.playerId!,
                          });
                          setError(message);
                          if (message === null) {
                            toast(
                              `${name} est ${agree(friend.sex, 'invité', 'invitée')} dans ${team.name}.`,
                            );
                          }
                        }}
                      />
                    ) : (
                      <Text className="font-body-semibold text-xs text-ink-muted">
                        {status === 'MEMBER'
                          ? 'Déjà dans l’équipe'
                          : agree(friend.sex, 'Déjà invité', 'Déjà invitée')}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
              <View className="self-end">
                <Button label="Fermer" variant="secondary" size="sm" onPress={() => close()} />
              </View>
            </View>
          </View>
        </ThemeScope>
      </Modal>
    </>
  );
}
