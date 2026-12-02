import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/**
 * A short message above a form: an error, or a success after an email link. `action` (a small
 * button, e.g. "Renvoyer l’email") sits inside the block, at the end of the line, and goes
 * under the text when the window is narrow.
 */
export function Notice({
  tone,
  message,
  action,
}: {
  tone: 'error' | 'success' | 'info';
  message: string;
  action?: ReactNode;
}) {
  const styles = {
    error: { box: 'border-danger bg-danger-soft', text: 'text-danger' },
    success: { box: 'border-brand bg-brand-soft', text: 'text-brand-dark' },
    info: { box: 'border-line bg-surface', text: 'text-ink' },
  }[tone];
  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      className={`flex-row flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-4 py-3 ${styles.box}`}
    >
      <Text className={`min-w-[200px] flex-1 font-body-medium text-sm ${styles.text}`}>
        {message}
      </Text>
      {action}
    </View>
  );
}
