import { useWindowDimensions } from 'react-native';

/**
 * From this width on, the web app uses the desktop layout of the mock-ups (#123): a sidebar
 * instead of the bottom tab bar, and screens in columns. Phones and the installed PWA stay
 * below it, in the mobile layout.
 */
export const WIDE_MIN_WIDTH = 1024;

export function isWide(width: number): boolean {
  return width >= WIDE_MIN_WIDTH;
}

/** True on a wide window. Follows resizing live. */
export function useWideLayout(): boolean {
  return isWide(useWindowDimensions().width);
}
