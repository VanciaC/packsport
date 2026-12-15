import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Platform, View } from 'react-native';

import { sectionScroll, useScreenScroll } from './screenScroll';

/** How long the new section has to settle (its entrance, its data) before the page decides. */
const SETTLE_MS = 300;
/** How long the page keeps its height while it scrolls up, in ms: the smooth scroll's length. */
const HOLD_MS = 420;

/**
 * Where the sections of a page take turns (#56, "Noter": Joueurs, MVP, Équipe), under `header`
 * (the section tabs). When the section changes, the page keeps its height for a moment, so the
 * browser doesn't snap the scroll to the top when the new one is shorter, or still loading; if
 * the window would then end below it, or the player had scrolled past its start, the page
 * scrolls up smoothly, to the tabs at most, then lets go. The scroll stays where it is otherwise.
 */
export function SectionStage({
  section,
  header,
  gap,
  children,
}: {
  section: string;
  header?: ReactNode;
  gap: number;
  children: ReactNode;
}) {
  const screen = useScreenScroll();
  const stage = useRef<ComponentRef<typeof View>>(null);
  const inner = useRef<ComponentRef<typeof View>>(null);
  const floor = useRef<ComponentRef<typeof View>>(null);
  const holding = useRef(false);
  // The sections' own height, without the hold: read from the page on the web (onLayout may
  // not come for a view already there), from onLayout on a phone.
  const laidOut = useRef(0);
  const heightNow = () =>
    (inner.current as unknown as { offsetHeight?: number } | null)?.offsetHeight ?? laidOut.current;
  const last = useRef(0);
  const shown = useRef(section);
  const heldFrom = useRef(0);
  const [hold, setHold] = useState<number | null>(null);

  // On the web, the floor is set on the page itself after each render, at the sections' height:
  // while React swaps the sections, the browser may lay the page out halfway, and a page shorter
  // for an instant snaps its scroll to the top. On a phone, the hold is a state.
  const setFloor = (height: number | null) => {
    const node = floor.current as unknown as { style?: { minHeight: string } } | null;
    if (Platform.OS === 'web' && node?.style) {
      node.style.minHeight = height === null ? '' : `${height}px`;
    } else {
      setHold(height);
    }
  };

  // A new section: held at the old height until it has settled. First, so `last` is still the
  // old section's height.
  useLayoutEffect(() => {
    if (shown.current === section) return;
    shown.current = section;
    heldFrom.current = last.current;
    holding.current = true;
    setFloor(last.current);
  }, [section]);
  // After each render: the sections' height, for the next change, and the web floor at it.
  useLayoutEffect(() => {
    last.current = heightNow();
    if (Platform.OS === 'web' && !holding.current) {
      const node = floor.current as unknown as { style?: { minHeight: string } } | null;
      if (node?.style) node.style.minHeight = `${last.current}px`;
    }
  });

  // Then, once the new section has settled, decide where to scroll and let go.
  useEffect(() => {
    if (heldFrom.current === 0) return undefined;
    let release: ReturnType<typeof setTimeout> | undefined;
    const settled = setTimeout(() => {
      if (!screen) {
        holding.current = false;
        setFloor(Platform.OS === 'web' ? heightNow() : null);
        return;
      }
      screen.topOf(stage.current, (sectionTop) => {
        const target = sectionScroll({
          y: screen.y(),
          viewport: screen.viewport(),
          content: screen.content(),
          from: heldFrom.current,
          to: heightNow(),
          sectionTop,
        });
        if (target !== null) screen.scrollTo(target);
        release = setTimeout(
          () => {
            holding.current = false;
            setFloor(Platform.OS === 'web' ? heightNow() : null);
          },
          target !== null ? HOLD_MS : 0,
        );
      });
    }, SETTLE_MS);
    return () => {
      clearTimeout(settled);
      if (release) clearTimeout(release);
    };
  }, [section, screen]);

  return (
    <View ref={stage} style={{ gap }}>
      {header}
      <View ref={floor} style={hold !== null ? { minHeight: hold } : undefined}>
        <View
          ref={inner}
          style={{ gap }}
          onLayout={(event) => {
            laidOut.current = event.nativeEvent.layout.height;
            // A section that changes by itself (its own filter) doesn't render the stage: without
            // this the floor would stay at its old height, an empty space under a shorter list.
            if (Platform.OS === 'web' && !holding.current) {
              last.current = heightNow();
              setFloor(last.current);
            }
          }}
        >
          {children}
        </View>
      </View>
    </View>
  );
}
