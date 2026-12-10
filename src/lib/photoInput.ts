/** Helpers for adding a photo without the file picker: pasting, dropping, or the phone's camera. */

/** Every image file in a paste or a drop, in order. */
export function imagesFromTransfer(data: DataTransfer | null): File[] {
  if (!data) return [];
  // Browsers differ: a pasted screenshot is in "items", a dropped file may only be in "files".
  const fromItems = Array.from(data.items ?? []).flatMap((item) => {
    if (item.kind !== "file" || !item.type.startsWith("image/")) return [];
    const file = item.getAsFile();
    return file ? [file] : [];
  });
  return fromItems.length ? fromItems : Array.from(data.files ?? []).filter((file) => file.type.startsWith("image/"));
}

/** The first image file in a paste or a drop, if there is one. */
export function imageFromTransfer(data: DataTransfer | null): File | null {
  return imagesFromTransfer(data)[0] ?? null;
}

/** True while something being dragged over the page includes files. */
export function draggingFiles(data: DataTransfer | null): boolean {
  return Boolean(data && Array.from(data.types ?? []).includes("Files"));
}

/**
 * Whether a paste should become a photo: it holds an image, and isn't text going into a text field
 * (copying from a web page can carry both, and then the text is what's meant).
 */
export function pastedImage(event: { clipboardData: DataTransfer | null; target: EventTarget | null }): File | null {
  return pastedImages(event)[0] ?? null;
}

/** Every image in a paste, under the same rule as pastedImage. */
export function pastedImages(event: { clipboardData: DataTransfer | null; target: EventTarget | null }): File[] {
  const files = imagesFromTransfer(event.clipboardData);
  if (!files.length) return [];
  const target = event.target as HTMLElement | null;
  const intoText = Boolean(target?.closest("input:not([type='file']):not([type='color']), textarea"));
  if (intoText && event.clipboardData?.types.includes("text/plain")) return [];
  return files;
}

/** Phones and tablets, where a "Take photo" button that opens the camera directly is useful. */
export function hasTouchCamera(): boolean {
  try {
    // "coarse" means a finger rather than a mouse.
    return window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
}
