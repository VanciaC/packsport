import { type ReactNode, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { agree } from '@/shared/grammar';
import { ThemeScope } from '@/shared/theme';
import { Button, ConfirmButton } from '@/shared/ui';

import type { Friend } from '../api/useFriends';

/** What removing a friend changes, in the confirmation window. */
export function removalMessage(friend: Friend): string {
  return `${agree(friend.sex, 'Il', 'Elle')} ne pourra plus t’inscrire à ses matchs, ni toi aux siens. Tu pourras ${agree(friend.sex, 'le', 'la')} rajouter avec son identifiant.`;
}

/**
 * A friend's actions on a phone (#289): one "…" button beside the name, so the row stays one
 * line high, opening a window that names each action ("Inviter dans une équipe", "Retirer de
 * mes amis") instead of icons that would need guessing. `action` gets `done`, to close this
 * window once its own one closes.
 */
export function FriendActions({
  friend,
  action,
  onRemove,
  disabled = false,
}: {
  friend: Friend;
  /** The action given by the route (inviting into a team), or nothing. */
  action?: (done: () => void) => ReactNode;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const name = friend.displayName ?? '';
  return (
    <>
      <Button
        label={`Actions pour ${name}`}
        icon="more"
        iconOnly
        variant="secondary"
        size="xs"
        onPress={() => setOpen(true)}
        disabled={disabled}
      />
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
        <ThemeScope>
          <View className="flex-1 items-center justify-center p-4">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              onPress={close}
              className="absolute inset-0 bg-canvas/80"
            />
            <View className="w-full max-w-md gap-4 rounded-2xl border-2 border-brand bg-surface p-5">
              <View className="gap-1">
                <Text
                  accessibilityRole="header"
                  className="font-display-bold text-2xl uppercase text-ink"
                >
                  {name}
                </Text>
                {friend.handle ? (
                  <Text className="font-body text-sm text-ink-muted">@{friend.handle}</Text>
                ) : null}
              </View>
              {/* Each action on its own line, the whole width: easy to hit with a thumb. */}
              <View className="gap-3">
                {action?.(close)}
                <ConfirmButton
                  label="Retirer de mes amis"
                  variant="danger"
                  size="sm"
                  title={`Retirer ${name} ?`}
                  message={removalMessage(friend)}
                  confirmLabel="Retirer"
                  onConfirm={() => {
                    close();
                    onRemove();
                  }}
                />
              </View>
              <View className="self-end">
                <Button label="Fermer" variant="secondary" size="sm" onPress={close} />
              </View>
            </View>
          </View>
        </ThemeScope>
      </Modal>
    </>
  );
}
