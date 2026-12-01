import { Animated, Pressable, Text, View } from 'react-native';

import { usePressScale } from './usePressScale';

/**
 * A number set with − and +, like a scoreboard (#156): goals, assists. The value is big in the
 * display font; `null` shows a dash until the first tap (a goal count not given yet). Read as
 * an adjustable element, moved one at a time.
 */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 99,
  size = 'md',
  disabled = false,
}: {
  /** Read by screen readers, e.g. "Buts de Zizou". */
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** lg: the score of a side; md: a player's stat. */
  size?: 'md' | 'lg';
  disabled?: boolean;
}) {
  const current = value ?? min;
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  const big = size === 'lg';
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: value === null ? 'non saisi' : String(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        set(event.nativeEvent.actionName === 'increment' ? current + 1 : current - 1)
      }
      className={`flex-row items-center ${big ? 'gap-3' : 'gap-1.5'} ${disabled ? 'opacity-50' : ''}`}
    >
      <StepButton
        sign="−"
        big={big}
        disabled={disabled || (value !== null && current <= min)}
        onPress={() => set(value === null ? min : current - 1)}
      />
      <Text
        className={`text-center font-display text-ink ${big ? 'w-16 text-6xl leading-[64px]' : 'w-8 text-2xl'}`}
      >
        {value === null ? '–' : value}
      </Text>
      <StepButton
        sign="+"
        big={big}
        disabled={disabled || current >= max}
        onPress={() => set(value === null ? min + 1 : current + 1)}
      />
    </View>
  );
}

function StepButton({
  sign,
  big,
  disabled,
  onPress,
}: {
  sign: '−' | '+';
  big: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const press = usePressScale(0.9);
  const plus = sign === '+';
  return (
    // Slanted like the buttons of the app, the sign kept upright.
    <Animated.View
      style={[press.style, { transform: [...press.style.transform, { skewX: '-8deg' }] }]}
    >
      <Pressable
        {...press.handlers}
        importantForAccessibility="no"
        accessibilityElementsHidden
        disabled={disabled}
        onPress={onPress}
        className={`items-center justify-center rounded-md ${big ? 'h-12 w-12' : 'h-9 w-9'} ${
          plus ? 'bg-brand active:bg-brand-dark' : 'border-2 border-brand active:bg-brand-soft'
        } ${disabled ? 'opacity-40' : ''}`}
      >
        <Text
          style={{ transform: [{ skewX: '8deg' }] }}
          className={`font-display-bold ${big ? 'text-3xl' : 'text-xl'} ${plus ? 'text-on-brand' : 'text-brand'}`}
        >
          {sign}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
