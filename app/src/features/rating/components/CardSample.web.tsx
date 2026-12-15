import { useEffect, useRef } from 'react';

import { cardArt, ORIGIN_X, ORIGIN_Y, paintSample, WORLD_H, WORLD_W } from '@/shared/theme/cardArt';

import type { CardLook } from '../model/cardSkin';

/** The size on the page, and the part of the card's world it shows. */
const WIDTH = 100;
const HEIGHT = 150;
const SCALE = 0.21;
const PIXELS = 0.45;

/** The samples still to paint: one per frame, so a long list opens at once and fills in. */
const waiting = new Set<() => void>();
let working = false;

function work() {
  const [next] = waiting;
  working = !!next;
  if (!next) return;
  waiting.delete(next);
  next();
  requestAnimationFrame(work);
}

/**
 * A card in miniature wearing a look (#300, #317), to choose one: its frame, background and aura,
 * still, and without any text. What is beside it says what it is.
 */
export function CardSample({ look }: { look: CardLook }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(look);
  useEffect(() => {
    const paint = () => {
      if (canvas.current) paintSample(canvas.current, cardArt(JSON.parse(key)), PIXELS);
    };
    waiting.add(paint);
    if (!working) {
      working = true;
      requestAnimationFrame(work);
    }
    return () => {
      waiting.delete(paint);
    };
  }, [key]);
  return (
    <div style={{ position: 'relative', overflow: 'hidden', width: WIDTH, height: HEIGHT }}>
      <canvas
        ref={canvas}
        aria-hidden
        style={{
          position: 'absolute',
          left: WIDTH / 2 - ORIGIN_X * SCALE,
          // Centred on the middle of the card, y = 270 in its world.
          top: HEIGHT / 2 - (ORIGIN_Y + 270) * SCALE,
          width: WORLD_W * SCALE,
          height: WORLD_H * SCALE,
        }}
      />
    </div>
  );
}
