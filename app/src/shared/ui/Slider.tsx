import { useRef, useState } from 'react';
import { View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { fillRatio, stepped, valueAt, type SliderScale } from './sliderMath';

type Props = SliderScale & {
  value: number;
  onChange: (value: number) => void;
  /** Read by screen readers, e.g. "Vitesse". */
  label: string;
  /** Read after the value, e.g. "Solide". */
  valueText?: string;
  /** Colour of the filled part and the thumb. */
  tone?: 'brand' | 'fair-play';
  /** Shown, faded, but not moved by a touch or a screen reader, e.g. a rating already validated. */
  disabled?: boolean;
};

const KEYS: Record<string, 1 | -1> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

const FILL = { brand: 'bg-brand', 'fair-play': 'bg-fair-play' } as const;

/**
 * A horizontal slider, drawn with plain views so it looks the same on every platform (React
 * Native has no built-in one). Touch or drag anywhere on the track; the value lands on the
 * nearest step. Screen readers get an "adjustable" element moved one step at a time.
 *
 * The finger position comes from the responder system: `locationX` when the touch starts
 * (relative to the track, since its children ignore touches), then the move of `pageX` from
 * there, which stays right even when the finger leaves the track.
 */
export function Slider({
  value,
  onChange,
  min,
  max,
  step,
  label,
  valueText,
  tone = 'brand',
  disabled = false,
}: Props) {
  const scale = { min, max, step };
  const [width, setWidth] = useState(0);
  const start = useRef({ x: 0, pageX: 0 });

  const update = (x: number) => {
    const next = valueAt(x, width, scale);
    if (next !== value) onChange(next);
  };

  const onGrant = (event: GestureResponderEvent) => {
    start.current = { x: event.nativeEvent.locationX, pageX: event.nativeEvent.pageX };
    update(start.current.x);
  };
  const onMove = (event: GestureResponderEvent) => {
    update(start.current.x + event.nativeEvent.pageX - start.current.pageX);
  };

  const percent = `${fillRatio(value, scale) * 100}%` as const;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{
        min,
        max,
        now: value,
        text: valueText ? `${value}, ${valueText}` : undefined,
      }}
      accessibilityState={{ disabled }}
      accessibilityActions={disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) =>
        onChange(stepped(value, event.nativeEvent.actionName === 'increment' ? 1 : -1, scale))
      }
      // On the web, the arrow keys move it too: React Native Web gives it the focus, not the keys.
      onKeyDown={(event) => {
        const move = KEYS[event.nativeEvent.key];
        if (!move || disabled) return;
        event.preventDefault();
        onChange(stepped(value, move, scale));
      }}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      // The track owns every touch, even locked: a sideways drag aimed at it never becomes a
      // swipe of the page or of the sheet around it. Locked, it then simply does nothing.
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      // Keep the drag when the page would like to scroll.
      onResponderTerminationRequest={() => false}
      onResponderGrant={disabled ? undefined : onGrant}
      onResponderMove={disabled ? undefined : onMove}
      className={`h-8 justify-center ${disabled ? 'opacity-40' : 'cursor-pointer'}`}
    >
      <View pointerEvents="none" className="h-2 overflow-hidden rounded-full bg-raised">
        <View style={{ width: percent }} className={`h-2 rounded-full ${FILL[tone]}`} />
      </View>
      <View
        pointerEvents="none"
        style={{ left: percent, marginLeft: -11 }}
        className={`absolute h-[22px] w-[22px] rounded-full border-[3px] border-canvas ${FILL[tone]}`}
      />
    </View>
  );
}
