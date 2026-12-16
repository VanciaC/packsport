import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { View } from 'react-native';

import {
  cardBox,
  onMatterReady,
  ORIGIN_X,
  ORIGIN_Y,
  paintBack,
  paintCard,
  swayAt,
  WORLD_H,
  WORLD_W,
  type CardArt,
  type CardBox,
} from '@/shared/theme/cardArt';
import { useReducedMotion } from '@/shared/ui';

import type { CardReverseProps, CardStageProps } from './CardStage';

/** How long the card takes to turn into another look, in ms (#319). */
const CHANGE = 420;
/** The middle of a card, in its world: it grows and fades around it. */
const MIDDLE = 290;

/** The most pixels per unit of the card's world: more is not seen, and slower. */
const FINEST = 1.6;
/** Over this time between two paintings (in ms), the card is drawn with fewer pixels. */
const TOO_SLOW = 30;

/** The canvas is larger than the card's place on the page: its aura fades out beyond. */
const layer = (box: CardBox, scale: number): CSSProperties => ({
  position: 'absolute',
  left: (-ORIGIN_X - box.left) * scale,
  top: (-ORIGIN_Y - box.top) * scale,
  width: WORLD_W * scale,
  height: WORLD_H * scale,
  pointerEvents: 'none',
});

const GHOST: CSSProperties = { position: 'absolute', pointerEvents: 'none', opacity: 0 };

/** Pixels per unit, by steps: a window being resized does not redraw everything each time. */
const pixels = (scale: number) =>
  Math.min(FINEST, Math.ceil(scale * Math.min(2, window.devicePixelRatio || 1) * 10) / 10);

/** What tells two looks apart: not the settings, which slide from one value to the next. */
const sceneOf = ({
  frameCode,
  background,
  fx,
  palette,
  metal,
  glow,
  ratingShape,
  ratingStyle,
  ratingNumber,
  layout,
  crest,
}: CardArt) =>
  JSON.stringify([
    frameCode,
    background,
    fx,
    palette,
    metal,
    glow,
    ratingShape,
    ratingStyle,
    ratingNumber,
    layout,
    crest,
  ]);

/** A copy of the look that leaves, fading out over the new one. */
function fadeAway(from: HTMLCanvasElement, ghost: HTMLCanvasElement, box: CardBox, was: Shown) {
  const { scale } = was;
  ghost.width = from.width;
  ghost.height = from.height;
  if (!from.width) return;
  ghost.getContext('2d')?.drawImage(from, 0, 0);
  Object.assign(ghost.style, {
    left: `calc(50% - ${ORIGIN_X * scale}px)`,
    top: `${(MIDDLE - box.top) * was.next - (ORIGIN_Y + MIDDLE) * scale}px`,
    width: `${WORLD_W * scale}px`,
    height: `${WORLD_H * scale}px`,
  });
  ghost.animate(
    [
      { opacity: 1, transform: 'scale(1)' },
      { opacity: 0, transform: 'scale(1.06)' },
    ],
    { duration: CHANGE, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' },
  ).onfinish = () => {
    // Nothing kept: these are large pictures.
    ghost.width = 0;
  };
}

/** The size the look that leaves was shown at, and the one of the look that comes. */
type Shown = { scale: number; next: number };

/**
 * The card's drawing around its texts (#317): one canvas under them, one over them, painted
 * together. The texts stay real texts: sharp, and read by screen readers.
 *
 * It moves only while it is on screen, and never for a player who asked for reduced motion. On a
 * slow phone, it is drawn with fewer pixels rather than jerkily. A new look comes in as the one
 * before fades away (#319), at once with reduced motion.
 */
export function CardStage({
  art,
  scale,
  value,
  trend,
  position,
  titled,
  animated,
  children,
}: CardStageProps) {
  const reduced = useReducedMotion();
  const live = animated && !reduced;
  const box = cardBox(art);
  const root = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const ghostUnder = useRef<HTMLCanvasElement>(null);
  const ghostOver = useRef<HTMLCanvasElement>(null);
  const shown = useRef({ scene: '', scale });
  // How much of the pixels a slow phone keeps: learnt once, not again at each change of look.
  const ease = useRef(1);

  // Before the page is shown again: the card never blinks between two looks.
  useLayoutEffect(() => {
    if (!root.current || !under.current || !over.current) return;
    const node = root.current;
    const canvases = { under: under.current, over: over.current };
    const scene = sceneOf(art);
    if (shown.current.scene && shown.current.scene !== scene && !reduced) {
      const was = { scale: shown.current.scale, next: scale };
      if (ghostUnder.current) fadeAway(canvases.under, ghostUnder.current, box, was);
      if (ghostOver.current) fadeAway(canvases.over, ghostOver.current, box, was);
    }
    shown.current = { scene, scale };
    let quality = Math.max(0.6, pixels(scale) * ease.current);
    let stopped = false;
    const paint = (t: number) =>
      paintCard(canvases, art, {
        scale: quality,
        t,
        live,
        value,
        trend,
        position,
        band: titled,
      });
    // Still, it is painted again once the parts that were not ready are (#338).
    let awaited = () => {};
    const settle = () => {
      if (!paint(0)) awaited = onMatterReady(settle);
    };
    if (live) paint(performance.now() / 1000);
    else settle();
    // The numbers were drawn with another font if the card's was not loaded yet.
    document.fonts?.ready.then(() => {
      if (!stopped && !live) paint(0);
    });
    if (!live) {
      node.style.transform = '';
      return () => {
        stopped = true;
        awaited();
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
        ease.current *= 0.75;
        pace = 16;
      }
      const t = now / 1000;
      paint(t);
      const { x, y } = swayAt(t);
      node.style.transform = `perspective(900px) rotateY(${y}deg) rotateX(${x}deg)`;
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver((news) => {
      cancelAnimationFrame(frame);
      if (news.at(-1)?.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(node);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
    // The key says everything about the drawing: the card's data is a new object at each read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art.key, scale, live, value, trend?.text, trend?.up, position, titled, reduced]);

  return (
    <View style={{ height: box.height * scale }}>
      <div ref={root} style={{ position: 'absolute', inset: 0 }}>
        <canvas ref={under} aria-hidden style={layer(box, scale)} />
        <canvas ref={ghostUnder} aria-hidden width={0} height={0} style={GHOST} />
        {children}
        <canvas ref={over} aria-hidden style={layer(box, scale)} />
        <canvas ref={ghostOver} aria-hidden width={0} height={0} style={GHOST} />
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
