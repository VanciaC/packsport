import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Animated, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';

/** What `Screen` gives its sections: register as an anchor, and which one is highlighted. */
export type AnchorRegistry = {
  register: (id: string, view: ComponentRef<typeof View> | null) => void;
  /** The anchor just scrolled to, with a nonce so the same one can flash again. */
  highlighted: { id: string; nonce: number } | null;
  /** An anchor laid out: if a link asked for it before it existed (data loading), go now. */
  laidOut: (id: string) => void;
};

export const AnchorContext = createContext<AnchorRegistry | null>(null);

/** How long the highlight stays around a section reached by a link, in ms. */
const HIGHLIGHT_MS = 1600;

/**
 * A section a link can open the page at (#232), e.g. the friend requests: `Screen` scrolls it to
 * the top and outlines it in yellow for a moment, so the eye finds what the link was about.
 * Several ids: the same place under several names (#393), e.g. a player's declared stats that
 * are also the first ones of the page.
 */
export function ScrollAnchor({
  id,
  children,
}: {
  id: string | readonly string[];
  children: ReactNode;
}) {
  // A string, so a list written inline does not register again on every render.
  const key = typeof id === 'string' ? id : id.join('\n');
  const registry = useContext(AnchorContext);
  const reduced = useReducedMotion();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [glow] = useState(() => new Animated.Value(0));
  const highlighted = registry?.highlighted;

  useEffect(() => {
    const ids = key.split('\n');
    ids.forEach((one) => registry?.register(one, ref.current));
    return () => ids.forEach((one) => registry?.register(one, null));
  }, [key, registry]);

  useEffect(() => {
    if (!highlighted || !key.split('\n').includes(highlighted.id)) return;
    glow.setValue(1);
    const fade = Animated.timing(glow, {
      toValue: 0,
      duration: reduced ? 0 : 600,
      delay: HIGHLIGHT_MS,
      useNativeDriver: NATIVE_DRIVER,
    });
    fade.start();
    return () => fade.stop();
  }, [highlighted, key, glow, reduced]);

  return (
    <View
      ref={ref}
      onLayout={() => key.split('\n').forEach((one) => registry?.laidOut(one))}
      collapsable={false}
    >
      {children}
      <Animated.View
        pointerEvents="none"
        className="absolute -inset-1.5 rounded-3xl border-2 border-brand"
        style={{ opacity: glow }}
      />
    </View>
  );
}
