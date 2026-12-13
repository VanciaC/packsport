import { positionLabel } from '@/features/sport';

/**
 * How the card shows a rating: out of 10 with one decimal ("7.1"), like the mock-ups. The API
 * sends each value twice, rounded and raw; the app formats the raw one itself.
 */

/** Shown in place of a value that has fewer than three raters (RG-09). */
export const HIDDEN_VALUE = '–';

/**
 * 7.14 → "7.1", 7.15 → "7.2" (half up, like the API's rounding), 8 → "8.0", null → "–".
 * Values are rounded on a whole number of tenths so 7.15 does not come out as 7.1 (in binary,
 * 7.15 is 7.1499999...).
 */
export function formatRating(value: number | null | undefined): string {
  if (value === null || value === undefined) return HIDDEN_VALUE;
  const tenths = Math.round(Number((value * 10).toPrecision(12)));
  return (tenths / 10).toFixed(1);
}

/**
 * The "atout" line of the card (US-56, #102): the title the player chose, or null to hide the
 * line. The API sends null until achievements exist; a blank title is hidden too.
 */
export function cardAtout(atout: string | null | undefined): string | null {
  const title = atout?.trim();
  return title ? title : null;
}

const FOOT_LABELS: Record<string, string> = {
  RIGHT: 'Pied droit',
  LEFT: 'Pied gauche',
  BOTH: 'Deux pieds',
};

/** "RIGHT" → "Pied droit"; null when the player hides it or the code is unknown. */
export function footLabel(strongFoot: string | null | undefined): string | null {
  return strongFoot ? (FOOT_LABELS[strongFoot] ?? null) : null;
}

/**
 * "@Zizou#K7Q · Milieu · Pied gauche": the handle, then the favourite position and the strong
 * foot (US-03) when the player chose them and shows them (the API sends null otherwise).
 */
export function cardSubtitle(
  handle?: string | null,
  position?: string | null,
  strongFoot?: string | null,
): string {
  return [
    handle ? `@${handle}` : null,
    position ? positionLabel(position) : null,
    footLabel(strongFoot),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** How the card shows a stat total (US-33, #54): French name and icon, by code. */
const STAT_DISPLAY: Record<string, { label: string; icon: 'ball' | 'boot' }> = {
  GOALS: { label: 'Buts', icon: 'ball' },
  ASSISTS: { label: 'Passes déc.', icon: 'boot' },
};

/**
 * The stat totals of the card in the order the API sends them, with their French name and icon;
 * a stat the app does not know keeps its code and has no icon.
 */
export function statTotals(
  stats: readonly { code?: string; total?: number }[] | null | undefined,
): { code: string; label: string; icon: 'ball' | 'boot' | null; total: number }[] {
  return (stats ?? []).flatMap(({ code, total }) =>
    code
      ? [
          {
            code,
            label: STAT_DISPLAY[code]?.label ?? code,
            icon: STAT_DISPLAY[code]?.icon ?? null,
            total: total ?? 0,
          },
        ]
      : [],
  );
}

/**
 * How much of the overall rating's ring is filled: the rating out of 10, from 0 to 1. Empty
 * while the rating is hidden (RG-04, RG-09).
 */
export function gaugeRatio(value: number | null | undefined): number {
  if (value === null || value === undefined || Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value / 10));
}
