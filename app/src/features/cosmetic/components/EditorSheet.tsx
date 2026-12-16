import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type ViewProps,
} from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, PAGE_SPRING, useReducedMotion } from '@/shared/ui';

import { sheetOpens } from '../model/sheet';

/** How long after a drag a click still belongs to it, in ms. */
const DRAG_CLICK_MS = 80;
/** How far the finger goes before it drags the sheet, in px: less is a tap. */
const START = 6;

/**
 * The options of the card editor on a phone (#338): under the card, or over the whole page to see
 * many at once. Its handle is dragged, or tapped. The content is laid out for the whole page as soon
 * as the sheet leaves its place, and for the strip once it is back: it never reflows on the way.
 */
export function EditorSheet({
  room,
  height,
  open,
  onOpen,
  onCover,
  children,
}: {
  /** The height of the page. */
  room: number;
  /** The height of the sheet in its place, under the card. */
  height: number;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** The sheet hides all that is behind it, or no longer does. */
  onCover: (covered: boolean) => void;
  /** `spread`: laid out for the whole page. */
  children: (spread: boolean) => ReactNode;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const rest = Math.max(0, room - height);
  // Laid out for the whole page as soon as it leaves its place, until it is back.
  const [away, setAway] = useState(open);
  const spread = open || away;
  const [y] = useState(() => new Animated.Value(open ? 0 : rest));
  // The drag: where the sheet was when taken, then the finger's last two points, for its speed.
  const held = useRef<{ from: number; start: number } | null>(null);
  const points = useRef<{ y: number; at: number }[]>([]);
  const draggedAt = useRef(0);

  const settle = () => {
    if (!open) onCover(false);
    const arrived = ({ finished }: { finished: boolean }) => {
      // Caught on the way: the drag decides.
      if (!finished) return;
      setAway(open);
      if (open) onCover(true);
    };
    const toValue = open ? 0 : rest;
    if (reduced) {
      y.setValue(toValue);
      arrived({ finished: true });
      return;
    }
    Animated.spring(y, { toValue, ...PAGE_SPRING, useNativeDriver: NATIVE_DRIVER }).start(arrived);
  };
  const restBefore = useRef(rest);
  useEffect(() => {
    // The window changed: the sheet is at once where it should be.
    if (restBefore.current !== rest) y.setValue(open ? 0 : rest);
    restBefore.current = rest;
    settle();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settle only reads these
  }, [open, rest, reduced, y]);

  const dragged = (pageY: number) => {
    const { from, start } = held.current ?? { from: rest, start: pageY };
    return Math.min(rest, Math.max(0, from + pageY - start));
  };
  const drop = () => {
    const [before, last] = points.current;
    const speed =
      before && last && last.at > before.at ? (last.y - before.y) / (last.at - before.at) : 0;
    const next = sheetOpens(dragged(last?.y ?? 0), speed, rest);
    held.current = null;
    draggedAt.current = Date.now();
    if (next === open) settle();
    else onOpen(next);
  };
  const note = (event: GestureResponderEvent) => {
    const { pageY, timestamp } = event.nativeEvent;
    points.current = [...points.current.slice(-1), { y: pageY, at: timestamp }];
  };
  const drag: ViewProps = {
    // Noted on every touch: a tap stays the button's.
    onStartShouldSetResponderCapture: (event) => {
      points.current = [];
      note(event);
      return false;
    },
    onMoveShouldSetResponder: (event) =>
      Math.abs(event.nativeEvent.pageY - (points.current[0]?.y ?? 0)) > START,
    onResponderGrant: (event) => {
      const start = event.nativeEvent.pageY;
      held.current = { from: open ? 0 : rest, start };
      y.stopAnimation((from) => {
        held.current = { from, start };
      });
      setAway(true);
      onCover(false);
    },
    onResponderMove: (event) => {
      note(event);
      y.setValue(dragged(event.nativeEvent.pageY));
    },
    onResponderRelease: drop,
    onResponderTerminate: drop,
  };

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: room,
        transform: [{ translateY: y }],
      }}
    >
      <View className="flex-1 overflow-hidden rounded-t-3xl border-t border-line bg-surface">
        <View className="min-h-0" style={{ height: spread ? room - 1 : height - 1 }}>
          {/* The browser leaves this part alone: no scroll, no pull to refresh. */}
          <View {...drag} className="touch-none select-none">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={open ? 'Voir ma carte' : 'Agrandir les options'}
              aria-expanded={open}
              hitSlop={{ top: 12 }}
              onPress={() => {
                if (Date.now() - draggedAt.current < DRAG_CLICK_MS) return;
                setAway(true);
                onOpen(!open);
              }}
              className="h-9 cursor-grab flex-row items-center justify-center gap-1.5 active:opacity-70"
            >
              <View className="absolute top-1.5 h-1 w-10 rounded-full bg-line" />
              <View className="flex-row items-center gap-1.5 pt-2.5">
                <View style={{ transform: [{ rotate: open ? '90deg' : '-90deg' }] }}>
                  <Icon name="chevron-right" size={14} strokeWidth={2.8} color={colors.brand} />
                </View>
                <Text className="font-body-semibold text-[13px] leading-4 text-ink">
                  {open ? 'Voir ma carte' : 'Tout voir'}
                </Text>
              </View>
            </Pressable>
          </View>
          {children(spread)}
        </View>
      </View>
    </Animated.View>
  );
}
