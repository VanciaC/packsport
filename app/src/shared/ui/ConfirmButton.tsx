import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { Button } from './Button';
import type { IconName } from './Icon';

/**
 * A button for what can't be undone (validate a match, delete it), #45: the first tap opens a
 * confirmation window over a darkened page, with a title saying what will happen, the details,
 * and two buttons saying what they do ("Annuler", "Supprimer le match") rather than "Oui" and
 * "Non". Tapping beside the window, or Escape on the web, cancels. React Native's Alert does
 * nothing on the web, hence a Modal.
 */
export function ConfirmButton({
  label,
  title,
  message,
  confirmLabel,
  variant = 'primary',
  icon,
  size = 'md',
  loading = false,
  disabled = false,
  onConfirm,
}: {
  label: string;
  /** The question, in a few words: "Supprimer ce match ?" */
  title: string;
  /** What it changes, in a sentence or two. */
  message: string;
  /** The action again, on the confirm button: "Supprimer le match". */
  confirmLabel: string;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  size?: 'md' | 'sm';
  loading?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const close = () => setAsking(false);
  const danger = variant === 'danger';
  return (
    <>
      <Button
        label={label}
        variant={variant}
        icon={icon}
        size={size}
        loading={loading}
        disabled={disabled}
        onPress={() => setAsking(true)}
      />
      <Modal visible={asking} transparent animationType="fade" onRequestClose={close}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Annuler"
          onPress={close}
          className="flex-1 items-center justify-center bg-canvas/80 p-4"
        >
          {/* A Pressable of its own, so a tap inside the window does not cancel. */}
          <Pressable
            accessibilityRole="alert"
            onPress={() => {}}
            className={`w-full max-w-md gap-4 rounded-2xl border-2 bg-surface p-5 ${
              danger ? 'border-danger' : 'border-brand'
            }`}
          >
            <View className="gap-2">
              <Text
                accessibilityRole="header"
                className={`font-display-bold text-2xl uppercase ${danger ? 'text-danger' : 'text-ink'}`}
              >
                {title}
              </Text>
              <Text className="font-body text-sm leading-5 text-ink-muted">{message}</Text>
            </View>
            <View className="flex-row flex-wrap justify-end gap-3">
              <Button label="Annuler" variant="secondary" size="sm" onPress={close} />
              <Button
                label={confirmLabel}
                variant={danger ? 'danger' : 'primary'}
                icon={icon}
                size="sm"
                onPress={() => {
                  close();
                  onConfirm();
                }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
