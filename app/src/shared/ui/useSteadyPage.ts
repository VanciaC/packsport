import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Platform, type LayoutChangeEvent, type ScrollView, type View } from 'react-native';

import { sectionScroll } from './screenScroll';

/** How long the new content has to come in before the page decides where to scroll. */
const SETTLE_MS = 300;
/** How often, and how many times at most, the page looks whether its smooth scroll is over. */
const CHECK_MS = 60;
const CHECKS = 18;

type WebNode = { offsetHeight?: number; style?: { minHeight: string } } | null;

/**
 * Holds the page's height while something in it changes (`keepSteady`, called by `Segmented`):
 * when a shorter part takes the place of a longer one near the end of the page, the browser would
 * snap the scroll up in one frame. The page stays as tall as it was, scrolls up smoothly to its
 * new end if the window is below it, then lets go. `Screen` puts `floor` around its content
 * (`column`).
 */
export function useSteadyPage({
  scroll,
  y,
  viewport,
  content,
}: {
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  y: RefObject<number>;
  viewport: RefObject<number>;
  content: RefObject<number>;
}) {
  const floor = useRef<ComponentRef<typeof View>>(null);
  const column = useRef<ComponentRef<typeof View>>(null);
  const laidOut = useRef(0);
  const held = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [minHeight, setMinHeight] = useState<number | undefined>(undefined);

  const onColumnLayout = useCallback((event: LayoutChangeEvent) => {
    laidOut.current = event.nativeEvent.layout.height;
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const keepSteady = useCallback(() => {
    const natural = () => (column.current as unknown as WebNode)?.offsetHeight ?? laidOut.current;
    // On the web, straight on the page: it must hold before the browser lays the change out.
    const hold = (height: number | null) => {
      held.current = height;
      const node = floor.current as unknown as WebNode;
      if (Platform.OS === 'web' && node?.style) {
        node.style.minHeight = height === null ? '' : `${height}px`;
      } else {
        setMinHeight(height ?? undefined);
      }
    };
    clearTimeout(timer.current);
    // Changed again while still held: the page keeps the taller of the two.
    hold(Math.max(held.current ?? 0, natural()));

    timer.current = setTimeout(() => {
      const target = sectionScroll({
        y: y.current,
        viewport: viewport.current,
        content: content.current,
        from: held.current ?? 0,
        to: Math.min(natural(), held.current ?? 0),
        // Never further up than the new end of the page asks for.
        sectionTop: y.current,
      });
      if (target === null) {
        hold(null);
        return;
      }
      scroll.current?.scrollTo({ y: target, animated: true });
      let left = CHECKS;
      const letGo = () => {
        left -= 1;
        if (left <= 0 || y.current <= target + 1) hold(null);
        else timer.current = setTimeout(letGo, CHECK_MS);
      };
      timer.current = setTimeout(letGo, CHECK_MS);
    }, SETTLE_MS);
  }, [scroll, y, viewport, content]);

  return {
    floor,
    column,
    onColumnLayout,
    floorStyle: minHeight === undefined ? undefined : { minHeight },
    keepSteady,
  };
}
