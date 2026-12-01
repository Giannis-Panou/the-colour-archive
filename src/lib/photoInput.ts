/** Helpers for adding a photo without the file picker: pasting, dropping, or the phone's camera. */

/** The first image file in a paste or a drop, if there is one. */
export function imageFromTransfer(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return Array.from(data.files ?? []).find((file) => file.type.startsWith("image/")) ?? null;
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
  const file = imageFromTransfer(event.clipboardData);
  if (!file) return null;
  const target = event.target as HTMLElement | null;
  const intoText = Boolean(target?.closest("input:not([type='file']):not([type='color']), textarea"));
  if (intoText && event.clipboardData?.types.includes("text/plain")) return null;
  return file;
}

/** Phones and tablets, where a "Take photo" button that opens the camera directly is useful. */
export function hasTouchCamera(): boolean {
  try {
    return window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
}
