/**
 * Where to scroll so a section shows at the top of the screen (#232), from positions measured
 * in the window: the current scroll, the section's top and the scroll view's top, and a margin
 * above the section. Never above the page's top.
 */
export function anchorScrollY(
  currentScroll: number,
  anchorTop: number,
  viewportTop: number,
  margin = 16,
): number {
  return Math.max(0, currentScroll + anchorTop - viewportTop - margin);
}

/** The params a link adds to open a page at a section: `at` changes on every tap. */
export function focusParams(focus: string | undefined, now: number = Date.now()) {
  return focus ? { focus, at: String(now) } : { at: String(now) };
}
