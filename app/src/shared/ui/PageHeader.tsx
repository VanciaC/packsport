import type { ReactNode } from 'react';
import { View } from 'react-native';

/** Height of the header's first line: a `Title`'s first line (text-4xl), a back button, the avatar. */
const LINE = 40;

/**
 * The top of a page: what names it (a `Title`, or the logo on the home page), with an optional
 * back button before it and an action after it, usually the player's avatar. The back button and
 * the action sit in boxes of the first line's height, aligned to the top: the avatar stays at the
 * same place on every page, whatever the subtitle's length.
 */
export function PageHeader({
  children,
  leading,
  action,
}: {
  children: ReactNode;
  /** Before the title, e.g. a back button. */
  leading?: ReactNode;
  /** At the end of the first line, e.g. the avatar that opens "Mon profil". */
  action?: ReactNode;
}) {
  return (
    <View className="flex-row items-start gap-3">
      {leading ? (
        <View style={{ height: LINE }} className="justify-center">
          {leading}
        </View>
      ) : null}
      <View style={{ minHeight: LINE }} className="min-w-0 flex-1 justify-center">
        {children}
      </View>
      {action ? (
        // At least the first line's height; a larger avatar (#254) is aligned to the title's top.
        <View style={{ minHeight: LINE }} className="justify-center">
          {action}
        </View>
      ) : null}
    </View>
  );
}
