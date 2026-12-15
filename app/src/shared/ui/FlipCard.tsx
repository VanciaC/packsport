import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import { draggedTurn, showsBack } from './flipTurn';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { useSwipe } from './useSwipe';

/** Depth of the 3D turn: lower is more dramatic. */
const PERSPECTIVE = 1000;
/** How long after a swipe a click still belongs to it, in ms. */
const SWIPE_CLICK_MS = 80;

/**
 * A card with two faces that turns over around its vertical axis (#222), like a trading card in
 * the hand. The front gives the size; the back lies over it, as tall, and scrolls inside if it
 * needs more.
 *
 * Swiping it left or right turns it that way (#281): it follows the finger, then settles on the
 * nearest face. While it turns it lifts towards the player, darkens on its edge, and a band of
 * light crosses it. With reduced motion, the faces cross-fade instead.
 *
 * The face turned away is hidden from screen readers and does not take taps: only one face is
 * ever there for the player.
 */
export function FlipCard({
  flipped,
  onFlip,
  front,
  back,
  lit = true,
}: {
  flipped: boolean;
  /** A swipe turned the card: true for the back. */
  onFlip: (flipped: boolean) => void;
  front: ReactNode;
  back: ReactNode;
  /** The light that crosses it while it turns; not on a card that is no plain rectangle (#317). */
  lit?: boolean;
}) {
  const reduced = useReducedMotion();
  const frame = useRef<ComponentRef<typeof View>>(null);
  // In half turns (see flipTurn.ts): even on the front, odd on the back.
  const [turn] = useState(() => new Animated.Value(flipped ? 1 : 0));
  // The face the card rests on, or is on its way to.
  const rest = useRef(flipped ? 1 : 0);
  const width = useRef(0);
  // Where the turn was when the finger took the card; null when nobody holds it.
  const grabbed = useRef<number | null>(null);
  const swipedAt = useRef(0);

  const settle = () => {
    if (reduced) {
      Animated.timing(turn, {
        toValue: rest.current,
        duration: 180,
        useNativeDriver: NATIVE_DRIVER,
      }).start();
      return;
    }
    // A spring: the card overshoots a little and settles, as if flicked.
    Animated.spring(turn, {
      toValue: rest.current,
      friction: 7,
      tension: 32,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  };

  // A tap, or the page: the back comes from the right, the front returns the same way. After a
  // swipe the card is already on its way to the right face.
  useEffect(() => {
    if (showsBack(rest.current) !== flipped) rest.current += flipped ? 1 : -1;
    settle();
    return () => turn.stopAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settle only reads refs and `reduced`
  }, [flipped, reduced, turn]);

  const swipe = useSwipe({
    onDrag: (dx) => {
      if (reduced) return;
      if (grabbed.current === null) {
        // Caught while it was still turning: it goes on from there.
        grabbed.current = rest.current;
        turn.stopAnimation((value) => {
          grabbed.current = value;
        });
      }
      turn.setValue(draggedTurn(grabbed.current, dx, width.current, rest.current));
    },
    onDragEnd: (step) => {
      grabbed.current = null;
      swipedAt.current = Date.now();
      // A swipe to the right (step -1) pushes the right edge away: the turn goes up.
      rest.current -= step;
      settle();
      if (step !== 0) onFlip(showsBack(rest.current));
    },
  });

  // On the web, releasing the mouse after a swipe also clicks what is under it, which would turn
  // the card straight back, or follow a link on it: that click is dropped before the faces.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    // react-native-web renders a View as a DOM element.
    const node = frame.current as unknown as HTMLElement | null;
    const dropSwipeClick = (event: MouseEvent) => {
      if (Date.now() - swipedAt.current > SWIPE_CLICK_MS) return;
      event.stopPropagation();
      event.preventDefault();
    };
    node?.addEventListener('click', dropSwipeClick, true);
    return () => node?.removeEventListener('click', dropSwipeClick, true);
  }, []);

  // 0 to 2 for a whole turn, then 0 to 1 for each half: the effects repeat at every turn.
  const [whole] = useState(() => Animated.modulo(turn, 2));
  const [half] = useState(() => Animated.modulo(turn, 1));

  const face = (side: 'front' | 'back') => {
    const front = side === 'front';
    if (reduced) {
      return {
        opacity: whole.interpolate({
          inputRange: [0, 1, 2],
          outputRange: front ? [1, 0, 1] : [0, 1, 0],
        }),
      };
    }
    return {
      backfaceVisibility: 'hidden' as const,
      // Not left to backfaceVisibility alone: a ScrollView has its own layer on the web, which
      // ignores it, and the back's list showed through the front, mirrored.
      opacity: whole.interpolate({
        inputRange: [0, 0.499, 0.5, 1.5, 1.501, 2],
        outputRange: front ? [1, 1, 0, 0, 1, 1] : [0, 0, 1, 1, 0, 0],
      }),
      transform: [
        { perspective: PERSPECTIVE },
        {
          rotateY: turn.interpolate({
            inputRange: [0, 1],
            outputRange: front ? ['0deg', '180deg'] : ['180deg', '360deg'],
          }),
        },
        { scale: half.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] }) },
      ],
    };
  };

  const light = reduced || !lit ? null : <TurnLight half={half} />;
  return (
    <View
      ref={frame}
      {...swipe}
      onLayout={(event) => {
        width.current = event.nativeEvent.layout.width;
      }}
      // Dragging the card with a mouse must not select its texts.
      className="select-none"
    >
      <Animated.View
        style={face('front')}
        pointerEvents={flipped ? 'none' : 'auto'}
        {...hiddenWhen(flipped)}
      >
        {front}
        {light}
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, face('back')]}
        pointerEvents={flipped ? 'auto' : 'none'}
        {...hiddenWhen(!flipped)}
      >
        {back}
        {light}
      </Animated.View>
    </View>
  );
}

/**
 * The light on a turning card: it darkens towards its edge while a bright band crosses it.
 * Nothing at rest. Clipped to the card's rounded corners.
 */
function TurnLight({ half }: { half: Animated.AnimatedModulo }) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden rounded-3xl">
      {/* Styles, not classes: NativeWind's do not reach an Animated.View. */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: colors['on-highlight'],
            opacity: half.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.3, 0] }),
          },
        ]}
      />
      <Animated.View
        style={{
          position: 'absolute',
          top: -40,
          bottom: -40,
          left: 0,
          width: '50%',
          opacity: half.interpolate({
            inputRange: [0, 0.1, 0.5, 0.9, 1],
            outputRange: [0, 0.6, 1, 0.6, 0],
          }),
          transform: [
            { translateX: half.interpolate({ inputRange: [0, 1], outputRange: [-160, 480] }) },
            { skewX: '-18deg' },
          ],
        }}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="flip-light" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={colors.highlight} stopOpacity={0} />
              <Stop offset="0.5" stopColor={colors.highlight} stopOpacity={0.28} />
              <Stop offset="1" stopColor={colors.highlight} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#flip-light)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Keeps a face out of the screen reader's way on iOS, Android and the web. */
function hiddenWhen(hidden: boolean) {
  return {
    accessibilityElementsHidden: hidden,
    importantForAccessibility: hidden ? ('no-hide-descendants' as const) : ('auto' as const),
    'aria-hidden': hidden,
  };
}
