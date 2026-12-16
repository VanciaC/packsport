import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { Button, Dialog, goBack } from '@/shared/ui';

/**
 * Asks before my changes are left behind (#326). The back arrow asks first. Any other way out (the
 * menu, the browser's own back) has already turned the page: the editor is still there under it, so
 * it asks then, and can bring me back. Closing the window is the browser's to ask.
 */
export function useLeaveGuard(dirty: boolean) {
  const [asking, setAsking] = useState<'before' | 'after' | null>(null);
  const unsaved = useRef(dirty);
  useEffect(() => {
    unsaved.current = dirty;
    if (!dirty || Platform.OS !== 'web') return undefined;
    const hold = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', hold);
    return () => window.removeEventListener('beforeunload', hold);
  }, [dirty]);
  useFocusEffect(
    useCallback(
      () => () => {
        if (unsaved.current) setAsking('after');
      },
      [],
    ),
  );
  const leave = () => goBack('/card');
  return {
    asking,
    close: () => setAsking(null),
    onBack: () => (dirty ? setAsking('before') : leave()),
    /** Goes on once I have answered, without asking again. */
    goOn: () => {
      unsaved.current = false;
      setAsking(null);
      if (asking === 'before') leave();
    },
  };
}

export function LeaveDialog({
  guard,
  saving,
  onSave,
  onDiscard,
}: {
  guard: ReturnType<typeof useLeaveGuard>;
  saving: boolean;
  /** True once saved. */
  onSave: () => Promise<boolean>;
  onDiscard: () => void;
}) {
  const stay = () => {
    if (guard.asking === 'after') router.navigate('/card-look');
    guard.close();
  };
  return (
    <Dialog
      visible={guard.asking !== null}
      title="Ta carte n’est pas enregistrée"
      message="Enregistre-la pour que tout le monde la voie. Sinon, tes derniers changements seront perdus."
      closeLabel="Revenir à ma carte"
      onClose={stay}
    >
      <Button
        label="Ne pas enregistrer"
        variant="secondary"
        size="sm"
        disabled={saving}
        onPress={() => {
          onDiscard();
          guard.goOn();
        }}
      />
      <Button
        label="Enregistrer"
        size="sm"
        loading={saving}
        onPress={async () => {
          // Refused: back to the card, where it still is.
          if (await onSave()) guard.goOn();
          else stay();
        }}
      />
    </Dialog>
  );
}
