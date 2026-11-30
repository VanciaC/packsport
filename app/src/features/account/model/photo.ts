/**
 * The rules of the profile photo on the app side (US-03, #20), without React. The API checks
 * the same ones (#92); checking first spares a 5 MB upload that would be refused, and gives a
 * message in the player's words.
 */

/** The API refuses bigger uploads with a 413 (spring.servlet.multipart.max-file-size). */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** The formats the API decodes. */
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** What the picker tells about the chosen image; either may be unknown. */
export type PickedPhoto = { mimeType?: string | null; fileSize?: number | null };

/**
 * Why the photo cannot be sent, or null if it can. An unknown type or size goes through: the
 * API has the last word.
 */
export function photoProblem({ mimeType, fileSize }: PickedPhoto): string | null {
  if (mimeType && !(PHOTO_TYPES as readonly string[]).includes(mimeType.toLowerCase())) {
    return 'Choisis une photo JPEG, PNG ou WebP.';
  }
  if (fileSize && fileSize > MAX_PHOTO_BYTES) {
    return 'Cette photo est trop lourde : 5 Mo maximum.';
  }
  return null;
}

/** The message for a refused upload, from the HTTP status and the API's own detail. */
export function uploadError(status: number, detail?: string): string {
  if (status === 413) return 'Cette photo est trop lourde : 5 Mo maximum.';
  if (status === 400 && detail) return detail;
  return 'Ta photo n’a pas pu être envoyée. Réessaie.';
}

/** A file name for the upload, from the type: the API ignores it, multipart needs one. */
export function photoFileName(mimeType?: string | null): string {
  const extension = { 'image/png': 'png', 'image/webp': 'webp' }[mimeType?.toLowerCase() ?? ''];
  return `photo.${extension ?? 'jpg'}`;
}
