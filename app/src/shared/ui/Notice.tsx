import { Text, View } from 'react-native';

/** A short message above a form: an error, or a success after an email link. */
export function Notice({ tone, message }: { tone: 'error' | 'success' | 'info'; message: string }) {
  const styles = {
    error: 'border-danger bg-danger-soft text-danger',
    success: 'border-brand bg-brand-soft text-brand-dark',
    info: 'border-line bg-surface text-ink',
  }[tone];
  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      className={`rounded-lg border px-3 py-2 ${styles}`}
    >
      <Text className={`text-sm ${styles}`}>{message}</Text>
    </View>
  );
}
