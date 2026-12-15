import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, View, type LayoutChangeEvent } from 'react-native';

import { useReducedMotion } from './motion';

/** How long a part takes to open or close: slow enough for the eye to follow the page. */
const COLLAPSE_MS = 300;

/**
 * A part of a page that opens and closes by growing and shrinking. Taken away at once, it would
 * drop the end of the page by its whole height: scrolled down, the browser then throws the page
 * up in one frame. Shrinking, the page follows it. Everything that folds goes through here.
 *
 * The space above the content belongs inside it (padding), or it would come and go in one frame.
 */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [height] = useState(() => new Animated.Value(0));
  const natural = useRef(0);
  // `moving` holds the height; `open` lets the content take its own; `closed` draws nothing.
  const [phase, setPhase] = useState<'open' | 'closed' | 'moving'>(open ? 'open' : 'closed');
  const [target, setTarget] = useState(open);
  if (target !== open) {
    setTarget(open);
    setPhase('moving');
  }

  const move = (to: number) => {
    Animated.timing(height, {
      toValue: to,
      // Nothing to show yet, or motion reduced: straight to the end.
      duration: reduced || natural.current === 0 ? 0 : COLLAPSE_MS,
      easing: Easing.inOut(Easing.quad),
      // A height is laid out: not on the native driver.
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) setPhase(open ? 'open' : 'closed');
    });
  };
  const latestMove = useRef(move);
  useEffect(() => {
    latestMove.current = move;
  });
  useEffect(() => {
    if (phase !== 'moving') return;
    if (!open) latestMove.current(0);
    // Opened again while closing: its height is known, no new layout will come.
    else if (natural.current > 0) latestMove.current(natural.current);
  }, [open, phase]);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    if (next === natural.current) return;
    natural.current = next;
    // Closing starts from the height shown.
    if (phase === 'open') height.setValue(next);
    else if (open) move(next);
  };

  if (phase === 'closed') return null;
  return (
    <Animated.View style={phase === 'moving' ? { height, overflow: 'hidden' } : undefined}>
      <View onLayout={onLayout}>{children}</View>
    </Animated.View>
  );
}
