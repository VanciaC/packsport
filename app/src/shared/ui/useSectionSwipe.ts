import { useIsFocused } from 'expo-router';

import { useHoldTabSwipe } from './tabSwipe';
import { useSwipe } from './useSwipe';
import { useWheelSwipe } from './wheelSwipe';

/**
 * Two fingers turn the sections of a page (#56), like its tabs: a swipe on a phone, the trackpad
 * on a computer. While the page shows, two fingers are its own, not a change of tab. Spread the
 * props it returns on the view that covers the page. `oneFinger` lets one finger do it too.
 */
export function useSectionSwipe<T extends string>({
  sections,
  current,
  onChange,
  oneFinger = false,
}: {
  sections: readonly T[];
  current: T;
  onChange: (section: T) => void;
  oneFinger?: boolean;
}) {
  const focused = useIsFocused();
  const step = (by: -1 | 1) => {
    const next = sections[sections.indexOf(current) + by];
    if (next) onChange(next);
  };
  useHoldTabSwipe(focused);
  useWheelSwipe(step, focused);
  return useSwipe({
    onPrevious: () => step(-1),
    onNext: () => step(1),
    oneFinger,
    twoFingers: true,
  });
}
