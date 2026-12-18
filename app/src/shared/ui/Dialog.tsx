import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { ThemeScope } from '@/shared/theme';

/**
 * A window over a darkened page that asks something before going on (#45): a title saying what will
 * happen, the details, and the buttons given as children. A tap beside it, or Escape on the web,
 * closes it. React Native's Alert does nothing on the web, hence a Modal.
 */
export function Dialog({
  visible,
  title,
  message,
  danger = false,
  closeLabel = 'Annuler',
  picture,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  message: string;
  danger?: boolean;
  /** What a tap beside the window does, for screen readers. */
  closeLabel?: string;
  /** #357: a picture above the title, e.g. a friend's photo or a team's crest. */
  picture?: ReactNode;
  onClose: () => void;
  /** The buttons, the main one last. */
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center p-4">
          {/* The darkened page, beside the window rather than around it: a button may not
              hold other buttons on the web. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            onPress={onClose}
            className="absolute inset-0 bg-canvas/80"
          />
          <View
            accessibilityRole="alert"
            className={`w-full max-w-md gap-4 rounded-2xl border-2 bg-surface p-5 ${
              danger ? 'border-danger' : 'border-brand'
            }`}
          >
            {picture ? <View className="items-center">{picture}</View> : null}
            <View className="gap-2">
              <Text
                accessibilityRole="header"
                className={`font-display-bold text-2xl uppercase ${danger ? 'text-danger' : 'text-ink'}`}
              >
                {title}
              </Text>
              <Text className="font-body text-sm leading-5 text-ink-muted">{message}</Text>
            </View>
            <View className="flex-row flex-wrap justify-end gap-3">{children}</View>
          </View>
        </View>
      </ThemeScope>
    </Modal>
  );
}
