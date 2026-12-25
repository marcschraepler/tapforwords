const TEXT_FIELD = 'textarea, input, [contenteditable="true"]';

/**
 * The picture somebody pastes with the paste command of their device, or `null` if the paste is about something else.
 * Only the event the person triggers is read, never the clipboard itself; HTML and addresses of pictures are ignored.
 */
export function pastedImage(e: ClipboardEvent): File | null {
  const data = e.clipboardData;
  if (!data || e.defaultPrevented) return null;
  const image = [...data.files].find((f) => /^image\/(?!svg)/.test(f.type));
  if (!image) return null;
  // Office programs add a picture of the copied text: in a text field the text is meant.
  const inText = e.target instanceof Element && e.target.closest(TEXT_FIELD) !== null;
  return inText && data.types.includes('text/plain') ? null : image;
}
