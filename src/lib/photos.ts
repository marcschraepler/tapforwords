/**
 * My photos in Sprechhilfe. Personally meaningful photos are the best
 * studied way to support conversations in aphasia (McKelvey 2010, PMID 20139353;
 * Thiessen 2022, PMID 35858268). They stay on the device and never go into a link.
 */
export const PHOTO_MAX_COUNT = 12;
export const PHOTO_MAX_EDGE = 1200;
export const PHOTO_TEXT_MAX_LENGTH = 200;
/** A photo as text, in files and for the picture of a topic. */
export const IMAGE_URL = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export function scale(width: number, height: number, maxEdge = PHOTO_MAX_EDGE): { breite: number; height: number } {
  const factor = Math.min(1, maxEdge / Math.max(width, height, 1));
  return { breite: Math.max(1, Math.round(width * factor)), height: Math.max(1, Math.round(height * factor)) };
}

export const cleanPhotoText = (text: string): string => text.replace(/\s+/g, ' ').trim().slice(0, PHOTO_TEXT_MAX_LENGTH);
