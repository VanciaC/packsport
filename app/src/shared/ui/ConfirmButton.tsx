import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from './Button';
import type { IconName } from './Icon';

/** How long the question waits for an answer before going back to the plain button, in ms. */
const ASK_MS = 6000;

/**
 * A button for what can't be undone (validate a match, delete it): the first tap asks
 * `question`, in a bubble under "Oui" and "Non" shown in place (React Native's Alert does nothing on the web), and
 * goes back by itself without an answer. Like the logout button (#148).
 */
export function ConfirmButton({
  label,
  question,
  confirmLabel = 'Oui',
  variant = 'primary',
  icon,
  size = 'md',
  loading = false,
  disabled = false,
  onConfirm,
}: {
  label: string;
  /** What the player confirms, e.g. "Valider définitivement ?" */
  question: string;
  confirmLabel?: string;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  size?: 'md' | 'sm';
  loading?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setAsking(false), ASK_MS);
    return () => clearTimeout(timer);
  }, [asking]);

  if (!asking || loading) {
    return (
      <Button
        label={label}
        variant={variant}
        icon={icon}
        size={size}
        loading={loading}
        disabled={disabled}
        onPress={() => setAsking(true)}
      />
    );
  }
  // The answers take the button's place, the question floats in a bubble under them (#45):
  // the row the button sits in keeps its height, nothing beside it moves.
  return (
    <View accessibilityRole="alert">
      <View className="flex-row gap-2">
        <Button
          label={confirmLabel}
          variant={variant === 'danger' ? 'danger' : 'primary'}
          size="sm"
          onPress={() => {
            setAsking(false);
            onConfirm();
          }}
        />
        <Button label="Non" variant="secondary" size="sm" onPress={() => setAsking(false)} />
      </View>
      <View
        className={`absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border bg-surface px-3 py-2 ${
          variant === 'danger' ? 'border-danger' : 'border-brand'
        }`}
      >
        <Text
          className={`font-body-semibold text-sm ${variant === 'danger' ? 'text-danger' : 'text-ink'}`}
        >
          {question}
        </Text>
      </View>
    </View>
  );
}
