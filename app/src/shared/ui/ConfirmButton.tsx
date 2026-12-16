import { useState } from 'react';

import { Button } from './Button';
import { Dialog } from './Dialog';
import type { IconName } from './Icon';

/**
 * A button for what can't be undone (validate a match, delete it), #45: the first tap opens a
 * confirmation window over a darkened page, with a title saying what will happen, the details,
 * and two buttons saying what they do ("Annuler", "Supprimer le match") rather than "Oui" and
 * "Non". Tapping beside the window, or Escape on the web, cancels.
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
  size?: 'md' | 'sm' | 'xs';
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
      <Dialog visible={asking} title={title} message={message} danger={danger} onClose={close}>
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
      </Dialog>
    </>
  );
}
