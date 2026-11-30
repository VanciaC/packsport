import { Text, View } from 'react-native';

/** A short message above a form: an error, or a success after an email link. */
export function Notice({ tone, message }: { tone: 'error' | 'success' | 'info'; message: string }) {
  const styles = {
    error: { box: 'border-danger bg-danger-soft', text: 'text-danger' },
    success: { box: 'border-brand bg-brand-soft', text: 'text-brand-dark' },
    info: { box: 'border-line bg-surface', text: 'text-ink' },
  }[tone];
  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      className={`rounded-2xl border px-4 py-3 ${styles.box}`}
    >
      <Text className={`font-body-medium text-sm ${styles.text}`}>{message}</Text>
    </View>
  );
}
