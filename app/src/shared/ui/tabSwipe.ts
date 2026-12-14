import { createContext, useContext, useEffect } from 'react';

/**
 * The tabs' two-finger swipe (#289), given by the layout with tabs. A screen whose own two-finger
 * swipe means something else holds it while it shows (rating a match: Joueurs, MVP, Équipe).
 */
export type TabSwipe = { hold: () => () => void };

export const TabSwipeContext = createContext<TabSwipe | null>(null);

/** While `active`, two fingers swiping are this screen's own, not a change of tab. */
export function useHoldTabSwipe(active: boolean): void {
  const swipe = useContext(TabSwipeContext);
  useEffect(() => (active && swipe ? swipe.hold() : undefined), [active, swipe]);
}
