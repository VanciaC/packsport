import { TipBubble } from '@/shared/ui';

import { useTip } from '../api/useTip';
import { TIP_TEXTS, type ScreenTip } from '../model/tips';

/**
 * The tip of a screen (#371), placed right next to the element it explains, until the player
 * closes it. `after` holds it back until another tip of the same screen is closed.
 */
export function FirstTip({
  tip,
  point = 'up',
  after,
}: {
  tip: ScreenTip;
  point?: 'up' | 'down';
  after?: ScreenTip;
}) {
  const { visible, dismiss } = useTip(tip, after);
  if (!visible) return null;
  const { title, message } = TIP_TEXTS[tip];
  return <TipBubble title={title} message={message} point={point} onClose={dismiss} />;
}
