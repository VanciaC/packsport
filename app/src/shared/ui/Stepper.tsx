import { useState } from 'react';
import { Animated, Pressable, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { usePressScale } from './usePressScale';
import { useWideLayout } from './useWideLayout';

/**
 * A number set with − and +, or typed straight in, like a scoreboard (#156): goals, assists.
 * The value is big in the display font; `null` shows a dash until something is given (a goal
 * count not entered yet). Tap the number to type it: only digits are kept, and the value stays
 * between `min` and `max`.
 */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 99,
  size = 'md',
  quiet = false,
  disabled = false,
}: {
  /** Read by screen readers, e.g. "Buts de Zizou". */
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /**
   * lg: the score of a side; md: a player's stat; sm: a dense table of stats; touch: a player's
   * stat on a phone (#344), buttons 44 px high for a finger, narrow so two fit side by side.
   */
  size?: 'sm' | 'md' | 'lg' | 'touch';
  /**
   * Neutral buttons, and the number in the brand colour once there is some: for a list with a
   * counter on each row, where the brand colour on every button would hide what was entered.
   */
  quiet?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const current = value ?? min;
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  const big = size === 'lg';
  // On a phone the two scores of a match must fit side by side in the board: a tighter lg.
  const wide = useWideLayout();
  const tight = big && !wide;
  const touch = size === 'touch';
  // What is being typed, while the field has the focus; otherwise the value itself.
  const [typing, setTyping] = useState<string | null>(null);
  const shown = typing ?? (value === null ? '' : String(value));

  return (
    <View
      className={`flex-row items-center ${touch ? '' : tight ? 'gap-1' : big ? 'gap-3' : 'gap-1.5'} ${disabled ? 'opacity-50' : ''}`}
    >
      <StepButton
        sign="−"
        label={`${label} : un de moins`}
        big={big}
        tight={tight}
        touch={touch}
        small={size === 'sm'}
        quiet={quiet}
        disabled={disabled || (value !== null && current <= min)}
        onPress={() => {
          setTyping(null);
          set(value === null ? min : current - 1);
        }}
      />
      <TextInput
        accessibilityLabel={label}
        value={shown}
        placeholder="–"
        placeholderTextColor={colors['ink-muted']}
        editable={!disabled}
        inputMode="numeric"
        keyboardType="number-pad"
        selectTextOnFocus
        maxLength={String(max).length}
        onFocus={() => setTyping(shown)}
        onBlur={() => setTyping(null)}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '');
          if (digits === '') {
            setTyping('');
            return;
          }
          // Shown as it will be kept: 5 typed where 3 is the most becomes 3 at once.
          const next = Math.min(max, Math.max(min, Number(digits)));
          setTyping(String(next));
          onChange(next);
        }}
        className={`rounded-md text-center font-display focus:bg-raised ${
          quiet && current > 0 ? 'text-brand' : 'text-ink'
        } ${
          tight
            ? 'h-14 w-11 text-5xl'
            : big
              ? 'h-16 w-20 text-6xl'
              : size === 'sm'
                ? 'h-8 w-8 text-xl'
                : touch
                  ? 'h-11 w-8 text-2xl'
                  : 'h-10 w-10 text-2xl'
        }`}
      />
      <StepButton
        sign="+"
        label={`${label} : un de plus`}
        big={big}
        tight={tight}
        touch={touch}
        small={size === 'sm'}
        quiet={quiet}
        disabled={disabled || current >= max}
        onPress={() => {
          setTyping(null);
          set(value === null ? min + 1 : current + 1);
        }}
      />
    </View>
  );
}

function StepButton({
  sign,
  label,
  big,
  tight,
  touch,
  small,
  quiet,
  disabled,
  onPress,
}: {
  sign: '−' | '+';
  label: string;
  big: boolean;
  /** A big button narrowed for a phone. */
  tight: boolean;
  /** 44 px high, for a finger on a phone. */
  touch: boolean;
  small: boolean;
  quiet: boolean;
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
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={onPress}
        className={`items-center justify-center rounded-md ${tight ? 'h-10 w-9' : big ? 'h-12 w-12' : small ? 'h-7 w-7' : touch ? 'h-11 w-9' : 'h-9 w-9'} ${
          quiet
            ? 'border border-line bg-raised active:border-brand'
            : plus
              ? 'bg-brand active:bg-brand-dark'
              : 'border-2 border-brand active:bg-brand-soft'
        } ${disabled ? 'opacity-40' : ''}`}
      >
        <Text
          style={{ transform: [{ skewX: '8deg' }] }}
          className={`font-display-bold ${big ? 'text-3xl' : touch ? 'text-2xl' : small ? 'text-base' : 'text-xl'} ${quiet ? 'text-ink' : plus ? 'text-on-brand' : 'text-brand'}`}
        >
          {sign}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
