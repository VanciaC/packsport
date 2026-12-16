import { useEffect, useRef, useState } from 'react';

import {
  cardArt,
  cardBox,
  cardTop,
  onMatterReady,
  ORIGIN_X,
  ORIGIN_Y,
  paintSample,
  WORLD_H,
  WORLD_W,
  type CardArt,
} from '@/shared/theme/cardArt';

import type { CardSampleProps } from './CardSample';

/** Between two samples, in ms: the card being changed next to them keeps moving smoothly. */
const PAUSE = 32;

/** The samples still to paint: one at a time, so a long list opens at once and fills in. */
const waiting = new Set<() => void>();
let working = false;

function work() {
  const [next] = waiting;
  working = !!next;
  if (!next) return;
  waiting.delete(next);
  next();
  setTimeout(() => requestAnimationFrame(work), PAUSE);
}

/** The photos already loaded, or on their way: one for all the samples. */
const photos = new Map<string, Promise<HTMLImageElement | null>>();

function loadPhoto(uri: string): Promise<HTMLImageElement | null> {
  let photo = photos.get(uri);
  if (!photo) {
    photo = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = uri;
    });
    photos.set(uri, photo);
  }
  return photo;
}

/** The part of the card's world a sample shows: all of it, or the overall rating up close. */
function view(art: CardArt, width: number, height: number, part: CardSampleProps['part']) {
  if (part === 'rating') {
    const { x, y, plate } = cardTop(art.layout).rating;
    return { scale: width / (140 * plate), x, y };
  }
  const box = cardBox(art);
  return {
    scale: Math.min(width / (box.width + 30), height / (box.height + 24)),
    x: 0,
    y: box.top + box.height / 2,
  };
}

/**
 * A card in miniature (#300, #319): the player's own, wearing a look, still. Painted when it comes
 * into sight, and again when the look changes. What is beside it says what it is.
 */
export function CardSample({
  look,
  badge = null,
  face,
  part = 'card',
  mini = false,
  width,
  height,
  dimmed = false,
}: CardSampleProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [seen, setSeen] = useState(false);
  const [painted, setPainted] = useState(false);
  // Up close, the rating at its largest, whatever its place on the card (#338).
  const art = cardArt(
    part === 'rating' && look
      ? { ...look, settings: { ...look.settings, layout: 'PHOTO_RIGHT' } }
      : look,
    badge,
  );
  const { scale, x, y } = view(art, width, height, part);
  const key = JSON.stringify([look, badge, face, mini]);

  useEffect(() => {
    if (!root.current) return;
    // Several changes may come at once (a row scrolled as it opens): the last one is true.
    const sight = new IntersectionObserver((news) => setSeen(news.at(-1)!.isIntersecting), {
      rootMargin: '120px',
    });
    sight.observe(root.current);
    return () => sight.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    let gone = false;
    const pixels = Math.ceil(scale * Math.min(2, window.devicePixelRatio || 1) * 20) / 20;
    const start = async () => {
      const photo = face.photoUri ? await loadPhoto(face.photoUri) : null;
      await document.fonts?.ready;
      if (gone) return;
      waiting.add(paint);
      if (!working) {
        working = true;
        requestAnimationFrame(work);
      }
      function paint() {
        if (!canvas.current) return;
        const whole = paintSample(canvas.current, art, pixels, { ...face, photo, mini });
        // Some of it is still being prepared (#338): back in the queue once it is ready.
        if (!whole) awaited = onMatterReady(start);
        setPainted(true);
      }
      stop = () => {
        waiting.delete(paint);
        awaited();
      };
    };
    let stop: () => void = () => undefined;
    let awaited: () => void = () => undefined;
    void start();
    return () => {
      gone = true;
      stop();
    };
    // The key says everything about the drawing: the look and the face are new objects each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, scale, seen]);

  return (
    <div
      ref={root}
      style={{
        position: 'relative',
        overflow: 'hidden',
        width,
        height,
        filter: dimmed ? 'grayscale(1)' : undefined,
        opacity: dimmed ? 0.45 : 1,
      }}
    >
      <canvas
        ref={canvas}
        aria-hidden
        style={{
          position: 'absolute',
          left: width / 2 - (ORIGIN_X + x) * scale,
          top: height / 2 - (ORIGIN_Y + y) * scale,
          width: WORLD_W * scale,
          height: WORLD_H * scale,
          opacity: painted ? 1 : 0,
          transition: 'opacity .25s',
        }}
      />
    </div>
  );
}
