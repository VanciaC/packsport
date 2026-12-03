import type { NewMatchForm, SideDraft } from './newMatch';

/**
 * The draft of "Enregistrer un match" (#153): the form as the player left it, kept on the device so
 * leaving the page loses nothing. It expires after 3 days (user's choice): a match is entered
 * in the days after it was played. Without React, so the rules are unit tested.
 */
export type MatchDraft = { form: NewMatchForm; savedAt: string };

export const DRAFT_TTL_MS = 3 * 24 * 60 * 60 * 1000;

/** True once the draft is older than the time to live: it is then dropped, not offered. */
export function isExpired(draft: MatchDraft, now: Date = new Date()): boolean {
  const saved = Date.parse(draft.savedAt);
  return Number.isNaN(saved) || now.getTime() - saved > DRAFT_TTL_MS;
}

/**
 * True when the form holds something worth keeping: anything beyond what a new form starts
 * with (today, 19:00, the player alone in side A). A form only opened is not a draft.
 */
export function isWorthKeeping(form: NewMatchForm, fresh: NewMatchForm): boolean {
  const sameSide = (a: SideDraft, b: SideDraft) =>
    a.guests.length === b.guests.length &&
    a.guests.every((guest, i) => guest === b.guests[i]) &&
    a.players.length === b.players.length &&
    a.players.every((player, i) => player.id === b.players[i]?.id);
  return !(
    form.date === fresh.date &&
    form.time === fresh.time &&
    form.location.trim() === fresh.location.trim() &&
    (form.center?.id ?? null) === (fresh.center?.id ?? null) &&
    form.playersPerSide === fresh.playersPerSide &&
    sameSide(form.sideA, fresh.sideA) &&
    sameSide(form.sideB, fresh.sideB)
  );
}

/** The stored text, back to a draft; null if it is not one (an old format, a broken value). */
export function parseDraft(text: string | null): MatchDraft | null {
  if (!text) return null;
  try {
    const value = JSON.parse(text) as Partial<MatchDraft>;
    const form = value.form as Partial<NewMatchForm> | undefined;
    const isSide = (side: unknown): side is SideDraft =>
      typeof side === 'object' &&
      side !== null &&
      Array.isArray((side as SideDraft).players) &&
      Array.isArray((side as SideDraft).guests);
    if (
      typeof value.savedAt !== 'string' ||
      !form ||
      typeof form.date !== 'string' ||
      typeof form.time !== 'string' ||
      typeof form.location !== 'string' ||
      typeof form.playersPerSide !== 'number' ||
      !isSide(form.sideA) ||
      !isSide(form.sideB)
    ) {
      return null;
    }
    // Drafts saved before the centers (#89) have none.
    const center = form.center ?? null;
    if (center !== null && (typeof center.id !== 'string' || typeof center.label !== 'string')) {
      return null;
    }
    return { ...(value as MatchDraft), form: { ...(form as NewMatchForm), center } };
  } catch {
    return null;
  }
}

/** "5 joueurs · 20/11/2026": what the draft holds, in one line. */
export function draftSummary(draft: MatchDraft): string {
  const { form } = draft;
  const players =
    form.sideA.players.length +
    form.sideA.guests.length +
    form.sideB.players.length +
    form.sideB.guests.length;
  const parts = [`${players} joueur${players > 1 ? 's' : ''}`, form.date];
  if (form.location.trim()) parts.push(form.location.trim());
  return parts.join(' · ');
}
