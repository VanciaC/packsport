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
 */
export function ScrollAnchor({ id, children }: { id: string; children: ReactNode }) {
  const registry = useContext(AnchorContext);
  const reduced = useReducedMotion();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [glow] = useState(() => new Animated.Value(0));
  const highlighted = registry?.highlighted;

  useEffect(() => {
    registry?.register(id, ref.current);
    return () => registry?.register(id, null);
  }, [id, registry]);

  useEffect(() => {
    if (!highlighted || highlighted.id !== id) return;
    glow.setValue(1);
    const fade = Animated.timing(glow, {
      toValue: 0,
      duration: reduced ? 0 : 600,
      delay: HIGHLIGHT_MS,
      useNativeDriver: NATIVE_DRIVER,
    });
    fade.start();
    return () => fade.stop();
  }, [highlighted, id, glow, reduced]);

  return (
    <View ref={ref} onLayout={() => registry?.laidOut(id)} collapsable={false}>
      {children}
      <Animated.View
        pointerEvents="none"
        className="absolute -inset-1.5 rounded-3xl border-2 border-brand"
        style={{ opacity: glow }}
      />
    </View>
  );
}
