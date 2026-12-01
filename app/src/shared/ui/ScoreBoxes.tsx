import { Text, View } from 'react-native';

/** One period of a score, the side shown on the left first. */
export type ScorePeriod = { left: number; right: number };

/**
 * A score in boxes like a scoreboard (#45): in each period the higher number in green, the
 * lower in red, a draw left plain. The bigger sizes for the board at the top of a page.
 */
export function ScoreBoxes({
  periods,
  size = 'md',
}: {
  periods: readonly ScorePeriod[];
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const box = {
    sm: 'min-w-9 rounded-md px-2 text-2xl leading-8',
    md: 'min-w-11 rounded-lg px-2.5 text-3xl leading-10',
    lg: 'min-w-12 rounded-lg px-3 text-4xl leading-[44px]',
    xl: 'min-w-20 rounded-xl px-4 text-7xl leading-[80px]',
  }[size];
  const tone = (mine: number, other: number) =>
    mine > other
      ? 'border-success bg-success-soft text-success'
      : mine < other
        ? 'border-danger bg-danger-soft text-danger'
        : 'border-raised bg-raised text-ink';
  return (
    <View className={`flex-row items-center ${size === 'sm' ? 'gap-2' : 'gap-4'}`}>
      {periods.map((period, index) => (
        <View key={index} className={`flex-row items-center ${size === 'sm' ? 'gap-1' : 'gap-2'}`}>
          <Text
            className={`border-2 text-center font-display ${box} ${tone(period.left, period.right)}`}
          >
            {period.left}
          </Text>
          <Text
            className={`font-display text-ink-muted ${size === 'xl' ? 'text-5xl' : size === 'lg' ? 'text-3xl' : 'text-lg'}`}
          >
            –
          </Text>
          <Text
            className={`border-2 text-center font-display ${box} ${tone(period.right, period.left)}`}
          >
            {period.right}
          </Text>
        </View>
      ))}
    </View>
  );
}
