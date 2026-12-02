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
  // The frame is a View of fixed height that centres the number. The number's size is set in
  // pixels so it can be nudged up: Barlow Condensed draws its digits 0.05 em below the middle of
  // its line (ascent 1000, descent 200, digit height 700, per 1000), measured from the font.
  const box = {
    sm: { frame: 'h-9 min-w-9 rounded-md px-2', font: 24 },
    md: { frame: 'h-11 min-w-11 rounded-lg px-2.5', font: 30 },
    lg: { frame: 'h-14 min-w-14 rounded-lg px-3', font: 38 },
    xl: { frame: 'h-20 min-w-20 rounded-xl px-4', font: 60 },
  }[size];
  const tone = (mine: number, other: number) =>
    mine > other
      ? { frame: 'border-success bg-success-soft', text: 'text-success' }
      : mine < other
        ? { frame: 'border-danger bg-danger-soft', text: 'text-danger' }
        : { frame: 'border-raised bg-raised', text: 'text-ink' };
  const number = (value: number, other: number) => {
    const colours = tone(value, other);
    return (
      <View className={`items-center justify-center border-2 ${box.frame} ${colours.frame}`}>
        <Text
          className={`text-center font-display ${colours.text}`}
          style={{
            fontSize: box.font,
            lineHeight: box.font,
            includeFontPadding: false,
            transform: [{ translateY: -DIGIT_DROP * box.font }],
          }}
        >
          {value}
        </Text>
      </View>
    );
  };
  return (
    <View className={`flex-row items-center ${size === 'sm' ? 'gap-2' : 'gap-4'}`}>
      {periods.map((period, index) => (
        <View key={index} className={`flex-row items-center ${size === 'sm' ? 'gap-1' : 'gap-2'}`}>
          {number(period.left, period.right)}
          <Text
            className={`font-display text-ink-muted ${size === 'xl' ? 'text-5xl' : size === 'lg' ? 'text-3xl' : 'text-lg'}`}
          >
            –
          </Text>
          {number(period.right, period.left)}
        </View>
      ))}
    </View>
  );
}

/** How far below the middle of its line Barlow Condensed draws a digit, in em. */
const DIGIT_DROP = 0.05;
