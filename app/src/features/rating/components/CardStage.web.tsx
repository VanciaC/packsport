import { useEffect, useRef, type CSSProperties } from 'react';
import { View } from 'react-native';

import {
  cardBox,
  ORIGIN_X,
  ORIGIN_Y,
  paintBack,
  paintCard,
  WORLD_H,
  WORLD_W,
  type CardBox,
} from '@/shared/theme/cardArt';
import { useReducedMotion } from '@/shared/ui';

import type { CardReverseProps, CardStageProps } from './CardStage';

/** The most pixels per unit of the card's world: more is not seen, and slower. */
const FINEST = 1.6;
/** Over this time between two paintings (in ms), the card is drawn with fewer pixels. */
const TOO_SLOW = 30;
/** How far the card sways, in degrees: alive, and its ratings still easy to read. */
const SWAY = { x: 2, y: 3.5 };

/** The canvas is larger than the card's place on the page: its aura fades out beyond. */
const layer = (box: CardBox, scale: number): CSSProperties => ({
  position: 'absolute',
  left: (-ORIGIN_X - box.left) * scale,
  top: (-ORIGIN_Y - box.top) * scale,
  width: WORLD_W * scale,
  height: WORLD_H * scale,
  pointerEvents: 'none',
});

/** Pixels per unit, by steps: a window being resized does not redraw everything each time. */
const pixels = (scale: number) =>
  Math.min(FINEST, Math.ceil(scale * Math.min(2, window.devicePixelRatio || 1) * 10) / 10);

/**
 * The card's drawing around its texts (#317): one canvas under them, one over them, painted
 * together. The texts stay real texts: sharp, and read by screen readers.
 *
 * It moves only while it is on screen, and never for a player who asked for reduced motion. On a
 * slow phone, it is drawn with fewer pixels rather than jerkily.
 */
export function CardStage({ art, scale, value, titled, animated, children }: CardStageProps) {
  const reduced = useReducedMotion();
  const live = animated && !reduced;
  const box = cardBox(art);
  const root = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!root.current || !under.current || !over.current) return;
    const node = root.current;
    const canvases = { under: under.current, over: over.current };
    let quality = pixels(scale);
    let stopped = false;
    const paint = (t: number) =>
      paintCard(canvases, art, { scale: quality, t, live, value, band: titled });
    paint(performance.now() / 1000);
    // The numbers were drawn with another font if the card's was not loaded yet.
    document.fonts?.ready.then(() => {
      if (!stopped && !live) paint(0);
    });
    if (!live) {
      node.style.transform = '';
      return () => {
        stopped = true;
      };
    }

    let frame = 0;
    let last = 0;
    let pace = 16;
    const tick = (now: number) => {
      const gap = now - last;
      last = now;
      // A long gap is the page coming back, not a slow phone.
      if (gap < 250) pace = pace * 0.95 + gap * 0.05;
      if (pace > TOO_SLOW && quality > 0.6) {
        quality = Math.max(0.6, quality * 0.75);
        pace = 16;
      }
      const t = now / 1000;
      paint(t);
      node.style.transform = `perspective(900px) rotateY(${Math.sin(t * 0.8) * SWAY.y}deg) rotateX(${Math.cos(t * 0.6) * SWAY.x}deg)`;
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(node);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
    // The key says everything about the drawing: the card's data is a new object at each read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art.key, scale, live, value, titled]);

  return (
    <View style={{ height: box.height * scale }}>
      <div ref={root} style={{ position: 'absolute', inset: 0 }}>
        <canvas ref={under} aria-hidden style={layer(box, scale)} />
        {children}
        <canvas ref={over} aria-hidden style={layer(box, scale)} />
      </div>
    </View>
  );
}

/** The card's other side: still, and painted once. */
export function CardReverse({ art, scale, children }: CardReverseProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = cardBox(art);
  useEffect(() => {
    if (canvas.current) paintBack(canvas.current, art, pixels(scale));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see CardStage
  }, [art.key, scale]);
  return (
    <View style={{ height: box.height * scale }}>
      <canvas ref={canvas} aria-hidden style={layer(box, scale)} />
      {children}
    </View>
  );
}
