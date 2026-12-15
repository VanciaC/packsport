import { useId, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Pressable, ScrollView, View, type AccessibilityRole } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { hiddenSides, nextStop } from './sideScrollFit';

/**
 * A row that scrolls sideways and shows it: on each side where something is hidden, the row fades
 * out under an arrow, which also scrolls it (a mouse cannot swipe). Nothing on a side where all is
 * in sight. Every sideways row goes through here.
 */
export function SideScroll({
  children,
  scrollRef,
  on = 'canvas',
  className,
  contentClassName,
  accessibilityRole,
  accessibilityLabel,
}: {
  children: ReactNode;
  /** To scroll the row from outside. */
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  /** The colour behind the row, which it fades into. */
  on?: 'canvas' | 'surface';
  /** On the frame around the row. */
  className?: string;
  contentClassName?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
}) {
  const own = useRef<ComponentRef<typeof ScrollView>>(null);
  const scroll = scrollRef ?? own;
  const place = useRef({ x: 0, view: 0, content: 0 });
  const [hidden, setHidden] = useState({ left: false, right: false });
  const moved = (change: Partial<{ x: number; view: number; content: number }>) => {
    place.current = { ...place.current, ...change };
    const next = hiddenSides(place.current);
    setHidden((now) => (now.left === next.left && now.right === next.right ? now : next));
  };
  const go = (towards: 'left' | 'right') =>
    scroll.current?.scrollTo({ x: nextStop(place.current, towards), animated: true });

  return (
    <View className={className}>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        className="[scrollbar-width:none]"
        contentContainerClassName={contentClassName}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        scrollEventThrottle={32}
        onScroll={(event) => moved({ x: event.nativeEvent.contentOffset.x })}
        onLayout={(event) => moved({ view: event.nativeEvent.layout.width })}
        onContentSizeChange={(content) => moved({ content })}
      >
        {children}
      </ScrollView>
      {hidden.left ? <Edge side="left" on={on} onPress={() => go('left')} /> : null}
      {hidden.right ? <Edge side="right" on={on} onPress={() => go('right')} /> : null}
    </View>
  );
}

/** The fade at one end and its arrow. Screen readers skip it: they go through the row itself. */
function Edge({
  side,
  on,
  onPress,
}: {
  side: 'left' | 'right';
  on: 'canvas' | 'surface';
  onPress: () => void;
}) {
  const { colors } = useTheme();
  // SVG ids are global to the page on the web.
  const id = `edge-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const left = side === 'left';
  return (
    <View
      aria-hidden
      pointerEvents="box-none"
      className={`absolute bottom-0 top-0 w-14 ${left ? 'left-0 items-start' : 'right-0 items-end'}`}
    >
      <View pointerEvents="none" className="absolute inset-0">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1={left ? '1' : '0'} y1="0" x2={left ? '0' : '1'} y2="0">
              <Stop offset="0" stopColor={colors[on]} stopOpacity={0} />
              <Stop offset="0.6" stopColor={colors[on]} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      <Pressable
        focusable={false}
        onPress={onPress}
        className="h-full w-8 items-center justify-center active:opacity-60"
      >
        <View style={{ transform: [{ rotate: left ? '180deg' : '0deg' }] }}>
          <Icon name="chevron-right" size={18} color={colors.brand} strokeWidth={2.6} />
        </View>
      </Pressable>
    </View>
  );
}
