import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Toast } from './Toast';
import { useWideLayout } from './useWideLayout';

type Shown = { id: number; message: string; tone: 'success' | 'error' };
type Show = (message: string, tone?: 'success' | 'error') => void;

const ToastContext = createContext<Show | null>(null);

/**
 * Shows toasts above every page, at the bottom of the window, over the content (#225): an action
 * that fails in a list (invite, remove, accept...) says so without pushing the page down.
 * One toast at a time: a new one replaces the one shown.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const wide = useWideLayout();
  const [shown, setShown] = useState<Shown | null>(null);
  const show = useCallback<Show>(
    (message, tone = 'success') =>
      setShown((current) => ({ id: (current?.id ?? 0) + 1, message, tone })),
    [],
  );
  return (
    <ToastContext.Provider value={show}>
      {children}
      {shown ? (
        <View
          pointerEvents="box-none"
          // Above the phone's tab bar; centred and narrow on a wide window.
          className={`absolute left-0 right-0 items-center px-4 ${wide ? 'bottom-6' : 'bottom-24'}`}
        >
          <View className="w-full max-w-md">
            <Toast
              id={shown.id}
              message={shown.message}
              tone={shown.tone}
              onHide={() => setShown(null)}
            />
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

/** Shows a toast: `show("Lien copié")`, or `show(message, 'error')`. */
export function useToast(): Show {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside a ToastProvider');
  return show;
}

/**
 * Same shape as an error state's setter, `setError(message | null)`: a message shows as an error
 * toast, null (the action worked) shows nothing.
 */
export function useErrorToast(): (message: string | null | undefined) => void {
  const show = useToast();
  return useCallback(
    (message) => {
      if (message) show(message, 'error');
    },
    [show],
  );
}
