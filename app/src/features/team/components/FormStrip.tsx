import { Text, View } from 'react-native';

import { formLetter, resultWord, type MatchResult } from '../model/teamPage';

// Full class names, so Tailwind finds them in the source.
const TONE: Record<MatchResult, string> = {
  WIN: 'bg-success-soft text-success',
  DRAW: 'bg-raised text-ink-muted',
  LOSS: 'bg-danger-soft text-danger',
};

/**
 * A team's form (US-11): its latest results as letters, latest first, coloured like the result
 * on a match card. Read whole by screen readers: "Forme : Victoire, Nul, Défaite".
 */
export function FormStrip({
  form,
  size = 'md',
}: {
  form: readonly MatchResult[];
  size?: 'sm' | 'md';
}) {
  if (form.length === 0) return null;
  const box = size === 'sm' ? 'h-6 w-6 rounded-md' : 'h-8 w-8 rounded-lg';
  return (
    <View
      accessible
      accessibilityLabel={`Forme : ${form.map(resultWord).join(', ')}`}
      className="flex-row gap-1"
    >
      {form.map((result, index) => (
        <View key={index} className={`items-center justify-center ${box} ${TONE[result]}`}>
          <Text
            className={`font-display-bold ${size === 'sm' ? 'text-xs' : 'text-sm'} ${TONE[result]}`}
          >
            {formLetter(result)}
          </Text>
        </View>
      ))}
    </View>
  );
}
