/**
 * Framing the profile photo before sending it (US-03, #20), without React. The photo shows in
 * a square frame, which it always covers: the player drags it and zooms in, and the API keeps
 * the area under the frame (cropX, cropY, cropWidth, cropHeight of PUT /api/me/photo).
 *
 * Positions are in points of the frame. `offsetX` and `offsetY` move the photo from where it
 * is centered; at zoom 1 its shorter side fits the frame exactly.
 */

export type Size = { width: number; height: number };

export type Framing = { zoom: number; offsetX: number; offsetY: number };

/** The area the API keeps, as fractions of the photo's width and height. */
export type CropArea = { x: number; y: number; width: number; height: number };

export const MIN_ZOOM = 1;
/** Four times closer: enough for a face in a group photo, before it gets blurry. */
export const MAX_ZOOM = 4;

/** Centered, as the API would crop it without framing. */
export const CENTERED: Framing = { zoom: MIN_ZOOM, offsetX: 0, offsetY: 0 };

/** Where the photo is drawn inside a frame `frame` points wide. */
export function photoRect(framing: Framing, photo: Size, frame: number) {
  const scale = (frame / Math.min(photo.width, photo.height)) * framing.zoom;
  const width = photo.width * scale;
  const height = photo.height * scale;
  return {
    left: (frame - width) / 2 + framing.offsetX,
    top: (frame - height) / 2 + framing.offsetY,
    width,
    height,
  };
}

/**
 * The same framing, moved back so the photo still covers the frame: no empty corner can end
 * up in the avatar.
 */
export function clamped(framing: Framing, photo: Size, frame: number): Framing {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, framing.zoom));
  const { width, height } = photoRect({ ...framing, zoom }, photo, frame);
  const maxX = (width - frame) / 2;
  const maxY = (height - frame) / 2;
  return {
    zoom,
    offsetX: within(framing.offsetX, maxX),
    offsetY: within(framing.offsetY, maxY),
  };
}

/** `value` kept between -limit and limit; `|| 0` turns the -0 of Math.max(-0, ...) into 0. */
function within(value: number, limit: number): number {
  return Math.min(limit, Math.max(-limit, value)) || 0;
}

/** Zooms around the middle of the frame: what is in the middle stays there. */
export function zoomed(framing: Framing, zoom: number, photo: Size, frame: number): Framing {
  const ratio = zoom / framing.zoom;
  return clamped(
    { zoom, offsetX: framing.offsetX * ratio, offsetY: framing.offsetY * ratio },
    photo,
    frame,
  );
}

/** The framing moved by a drag of `dx`, `dy` points. */
export function dragged(
  framing: Framing,
  dx: number,
  dy: number,
  photo: Size,
  frame: number,
): Framing {
  return clamped(
    { ...framing, offsetX: framing.offsetX + dx, offsetY: framing.offsetY + dy },
    photo,
    frame,
  );
}

/** The part of the photo under the frame, for the API. */
export function cropArea(framing: Framing, photo: Size, frame: number): CropArea {
  const rect = photoRect(clamped(framing, photo, frame), photo, frame);
  const fraction = (value: number) => Math.min(1, Math.max(0, value));
  const width = fraction(frame / rect.width);
  const height = fraction(frame / rect.height);
  return {
    x: Math.min(1 - width, fraction(-rect.left / rect.width)),
    y: Math.min(1 - height, fraction(-rect.top / rect.height)),
    width,
    height,
  };
}
