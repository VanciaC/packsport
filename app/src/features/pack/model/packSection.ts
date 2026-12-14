/** The sections of "Mon Pack" (#56), in their order on screen. */
export const PACK_SECTIONS = ['card', 'history', 'badges'] as const;

export type PackSection = (typeof PACK_SECTIONS)[number];

/** The section a link asks for (`?section=`), "Ma carte" otherwise. */
export function asPackSection(value: string | undefined): PackSection {
  return (PACK_SECTIONS as readonly string[]).includes(value ?? '')
    ? (value as PackSection)
    : 'card';
}

/** Which way a section slides in: from the right when it is further along, from the left else. */
export function slideFrom(from: PackSection, to: PackSection): 1 | -1 {
  return PACK_SECTIONS.indexOf(to) >= PACK_SECTIONS.indexOf(from) ? 1 : -1;
}
