import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Collapse } from './Collapse';
import { Icon } from './Icon';

/**
 * On the web, a thin scrollbar in the border colour, like the page's lines, rather than the
 * browser's own (#222). Phones show their own discreet indicator. A whole class string, so
 * Tailwind finds it.
 */
export const THIN_SCROLLBAR =
  '[scrollbar-color:rgb(var(--color-line))_transparent] [scrollbar-width:thin]';

/** Height of one person row and the gap under it, in points. */
const ROW = 58;
/** Rows seen at once; the half row under them says the list goes on. */
const ROWS_SEEN = 5.5;

/**
 * A list of people to pick from, closed behind a button that says how many there are (#227):
 * "Choisir parmi mes amis (12)". Open, `header` (a search field) comes first, then the rows,
 * which scroll past five. It stays open while picking, to add several in a row.
 */
export function PickList({
  label,
  count,
  header,
  children,
}: {
  /** What the button offers, without the count. */
  label: string;
  /** How many people there are to pick from. */
  count: number;
  /** Above the rows when open: the search field. */
  header?: ReactNode;
  /** The rows, and what to say when none matches. */
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${label}, ${count}`}
        onPress={() => setOpen(!open)}
        className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-3 active:opacity-80"
      >
        <Text className="min-w-0 flex-1 font-body-semibold text-sm text-ink">
          {label} <Text className="text-ink-muted">({count})</Text>
        </Text>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron-right" size={18} color={colors.brand} />
        </View>
      </Pressable>
      <Collapse open={open}>
        <View className="gap-2 pt-2">
          {header}
          <PeopleScroll>{children}</PeopleScroll>
        </View>
      </Collapse>
    </View>
  );
}

/**
 * Rows of people that scroll inside their panel past five, instead of growing the page (#226,
 * #227): the half row under the fifth says the list goes on.
 */
export function PeopleScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      nestedScrollEnabled
      style={{ maxHeight: ROW * ROWS_SEEN }}
      className={THIN_SCROLLBAR}
      contentContainerClassName="gap-1.5"
      // On a phone with the keyboard open, the first tap reaches the button instead of only
      // closing the keyboard.
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}
